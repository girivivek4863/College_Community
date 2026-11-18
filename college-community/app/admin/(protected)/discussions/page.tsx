import {
  getAdminAllChannels,
  getAdminChannelMessages,
  getClubsForChannelAssignment,
} from "@/app/actions/admin-chat";
import { getAcademicScopeOptions } from "@/app/actions/audience-scope";
import DiscussionModeration from "@/components/admin/DiscussionModeration";

export const metadata = {
  title: "Chat Moderation & Discussions — Admin Portal",
  description: "Monitor community chat channels, manage rooms, and moderate messages.",
};

export default async function AdminDiscussionsPage() {
  const [channels, clubs, departments] = await Promise.all([
    getAdminAllChannels(),
    getClubsForChannelAssignment(),
    getAcademicScopeOptions(),
  ]);

  const initialMessages =
    channels.length > 0 ? await getAdminChannelMessages(channels[0].id) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Community Chat &amp; Discussions
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Oversee campus discussion rooms, create new topic channels, and moderate student messages.
          </p>
        </div>
      </div>

      <DiscussionModeration
        initialChannels={channels}
        initialMessages={initialMessages}
        availableClubs={clubs}
        departments={departments}
      />
    </div>
  );
}

