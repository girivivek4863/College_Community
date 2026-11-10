import { getAdminLostFoundItems } from "@/app/actions/admin-lost-and-found";
import LostAndFoundModeration from "@/components/admin/LostAndFoundModeration";

export const metadata = {
  title: "Lost & Found Moderation — Admin Portal",
  description: "Review, moderate, resolve, and manage reported lost and found items across the campus.",
};

export default async function AdminLostAndFoundPage() {
  const items = await getAdminLostFoundItems();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Lost &amp; Found Moderation
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Review reported items, verify ownership transfers, mark items as resolved, and delete spam.
          </p>
        </div>
      </div>

      <LostAndFoundModeration initialItems={items} />
    </div>
  );
}

