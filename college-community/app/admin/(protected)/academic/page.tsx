import { getAcademicStructureTree } from "@/app/actions/academic-structure";
import AcademicStructureManager from "@/components/admin/AcademicStructureManager";

export const metadata = {
  title: "Academic Structure Management — College Admin",
  description: "Configure and manage college departments, courses/branches, semesters, and sections.",
};

export default async function AcademicStructurePage() {
  const tree = await getAcademicStructureTree();

  return (
    <div className="space-y-6">
      <AcademicStructureManager initialTree={tree} />
    </div>
  );
}

