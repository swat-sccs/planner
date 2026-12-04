"use client";

import {
  Badge,
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/react";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import { useMemo, useSyncExternalStore } from "react";

import {
  getPlannerNotifications,
  markPlannerNotificationsRead,
  NOTIFICATIONS_CHANGED_EVENT,
  type PlannerNotification,
} from "@/lib/plannerNotifications";

function subscribe(onChange: () => void) {
  window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Serialized so the snapshot compares by value between reads of localStorage.
const snapshot = () => JSON.stringify(getPlannerNotifications());

export default function NotificationBell() {
  const json = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const notifications = useMemo<PlannerNotification[]>(
    () => JSON.parse(json),
    [json]
  );
  const unreadCount = notifications.filter(({ read }) => !read).length;

  return (
    <Dropdown
      placement="bottom-end"
      onOpenChange={(isOpen) => isOpen && markPlannerNotificationsRead()}
    >
      <DropdownTrigger>
        <Button
          isIconOnly
          aria-label={
            unreadCount
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
          className="text-primary"
          variant="light"
        >
          <Badge
            color="secondary"
            content={unreadCount}
            isInvisible={unreadCount === 0}
            shape="circle"
            size="sm"
          >
            <NotificationsNoneRoundedIcon />
          </Badge>
        </Button>
      </DropdownTrigger>

      <DropdownMenu
        aria-label="Notifications"
        className="w-[min(22rem,calc(100vw-2rem))]"
        emptyContent="No notifications yet"
        items={notifications}
      >
        {(notification) => (
          <DropdownItem
            key={notification.id}
            className="py-3"
            description={notification.description}
            endContent={<OpenInNewRoundedIcon fontSize="small" />}
            href={notification.href}
            startContent={
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary/10 text-secondary">
                <AutoAwesomeRoundedIcon fontSize="small" />
              </div>
            }
            target="_blank"
          >
            <span className="font-semibold">{notification.title}</span>
          </DropdownItem>
        )}
      </DropdownMenu>
    </Dropdown>
  );
}
