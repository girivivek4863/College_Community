import { connection } from "next/server";
import { getAdminAnnouncements, getAdminBanners } from "@/app/actions/admin-content";
import { getAcademicScopeOptions } from "@/app/actions/audience-scope";
import ContentManagementTabs from "@/components/admin/ContentManagementTabs";

export const instant = false;

export const metadata = {
  title: "Content Management — Admin Portal",
  description: "Manage student hero banners and campus announcements.",
};

export default async function AdminContentManagementPage() {
  await connection();
  const [announcements, banners, departments] = await Promise.all([
    getAdminAnnouncements(),
    getAdminBanners(),
    getAcademicScopeOptions(),
  ]);

  return (
    <div className="space-y-6">
      <ContentManagementTabs
        initialAnnouncements={announcements}
        departments={departments}
        initialBanners={banners}
      />
    </div>
  );
}

