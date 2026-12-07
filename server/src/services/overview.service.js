import { Project, Message, Booking, ChatLog } from '../models/index.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function getOverviewStats() {
  const oneWeekAgo = new Date(Date.now() - SEVEN_DAYS_MS);

  const [totalProjects, unreadMessages, pendingBookings, chatsThisWeek] = await Promise.all([
    Project.countDocuments(),
    Message.countDocuments({ isRead: false }),
    Booking.countDocuments({ status: 'pending' }),
    ChatLog.countDocuments({ createdAt: { $gte: oneWeekAgo } }),
  ]);

  return {
    totalProjects,
    unreadMessages,
    pendingBookings,
    chatsThisWeek,
  };
}
