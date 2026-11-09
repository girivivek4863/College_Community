import { getAdminResources } from "@/app/actions/admin-resources";
import ResourceManager from "@/components/admin/ResourceManager";

export const metadata = {
  title: "Academic Resources — Admin Portal",
  description: "Manage syllabus, academic calendars, lecture notes, and past year question papers.",
};

// export const dynamic = "force-dynamic";

export default async function AdminResourcesPage() {
  const resources = await getAdminResources();

  return (
    <div className="space-y-6">
      <ResourceManager initialResources={resources} />
    </div>
  );
}

