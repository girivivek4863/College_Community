import { getAdminAnnouncements, getAdminBanners } from "@/app/actions/admin-content";
import ContentManagementTabs from "@/components/admin/ContentManagementTabs";

export const metadata = {
  title: "Content Management — Admin Portal",
  description: "Manage student hero banners and campus announcements.",
};

// export const dynamic = "force-dynamic";

export default async function AdminContentManagementPage() {
  const [announcements, banners] = await Promise.all([
    getAdminAnnouncements(),
    getAdminBanners(),
  ]);

  return (
    <div className="space-y-6">
      <ContentManagementTabs
        initialAnnouncements={announcements}
        initialBanners={banners}
      />
    </div>
  );
}

