export interface NotificationItem {
  notifId: number;
  titre: string;
  message: string;
  type: string;
  postId: number | null;
  createdAt: string;
  isRead: boolean;
}

export interface NotificationsFeed {
  notifications: NotificationItem[];
  unreadCount: number;
}
