import { getAdminClubs } from "@/app/actions/admin-clubs";
import ClubManager from "@/components/admin/ClubManager";

export const metadata = {
  title: "Clubs & Societies — Admin Portal",
  description: "Manage campus student clubs, societies, memberships, and category allocations.",
};

export default async function AdminClubsPage() {
  const clubs = await getAdminClubs();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Campus Clubs &amp; Societies
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Create, edit, organize, and monitor student societies, cultural organizations, and sports clubs.
          </p>
        </div>
      </div>

      <ClubManager initialClubs={clubs} />
    </div>
  );
}

