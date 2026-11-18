import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
// Ensure referenced models are registered for populate
import "@/models/Department";
import "@/models/Course";
import "@/models/Semester";
import "@/models/Section";
import { getStudentResources } from "@/app/actions/student-resources";
import StudentResourceExplorer from "@/components/student/StudentResourceExplorer";

export const metadata = {
  title: "Academic Resources — Student Hub",
  description: "Browse syllabus, academic calendar, lecture notes by subject, and past year question papers (PYQs).",
};

interface ResourcesPageProps {
  searchParams: Promise<{ type?: string; subject?: string; term?: string }>;
}

export default async function StudentResourcesPage({ searchParams }: ResourcesPageProps) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  await dbConnect();
  const student = await Student.findOne({ clerkId: userId })
    .populate("departmentId", "name")
    .populate("courseId", "name")
    .populate("semesterId", "name number")
    .populate("sectionId", "name")
    .lean();

  if (!student || !student.isOnboarded) {
    redirect("/onboarding");
  }

  const { type, subject, term } = await searchParams;

  const departmentObj = student.departmentId as any;
  const courseObj = student.courseId as any;
  const semesterObj = student.semesterId as any;
  const sectionObj = student.sectionId as any;

  const studentHierarchy = {
    departmentName: departmentObj?.name || student.branch || "University",
    courseName: courseObj?.name || "All Courses",
    semesterName: semesterObj?.name || student.yearOrSemester || "All Semesters",
    sectionName: sectionObj?.name || "",
  };

  // Fetch all resources matching student's branch, semester, and cohort scope
  const resources = await getStudentResources({
    departmentId: departmentObj?._id?.toString() || student.departmentId?.toString(),
    courseId: courseObj?._id?.toString() || student.courseId?.toString(),
    semesterId: semesterObj?._id?.toString() || student.semesterId?.toString(),
    sectionId: sectionObj?._id?.toString() || student.sectionId?.toString(),
    branch: student.branch,
    semester: student.yearOrSemester,
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 pb-12">
      <StudentResourceExplorer
        resources={resources}
        studentHierarchy={studentHierarchy}
        initialType={type || "All"}
        initialSubject={subject || ""}
        initialTerm={term || ""}
      />
    </main>
  );
}
