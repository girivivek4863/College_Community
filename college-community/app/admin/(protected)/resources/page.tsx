import { connection } from "next/server";
import { getAdminResources, getAdminResourceSubjects } from "@/app/actions/admin-resources";
import { getAcademicScopeOptions } from "@/app/actions/audience-scope";
import ResourceManager from "@/components/admin/ResourceManager";

export const instant = false;

export const metadata = {
  title: "Academic Resources — Admin Portal",
  description: "Manage syllabus, academic calendars, lecture notes, and past year question papers.",
};

export default async function AdminResourcesPage() {
  await connection();
  const [resources, departments, subjects] = await Promise.all([
    getAdminResources(),
    getAcademicScopeOptions(),
    getAdminResourceSubjects(),
  ]);

  return (
    <div className="space-y-6">
      <ResourceManager
        initialResources={resources}
        departments={departments}
        initialSubjects={subjects}
      />
    </div>
  );
}

