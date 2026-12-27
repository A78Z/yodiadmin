"use client";

import * as React from "react";
import {
  IconBrandWhatsapp,
  IconCamera,
  IconFileAi,
  IconFileDescription,
  IconPackage,
  IconUsers,
} from "@tabler/icons-react";

import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useWhatsAppSummary } from "@/hooks/use-whatsapp-summary";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession();
  const whatsapp = useWhatsAppSummary();

  const data = {
    user: {
      name: `${session?.user?.firstname} ${session?.user?.lastname}`,
      email: session?.user?.email || "",
      avatar: "/default-user.png",
    },
    navMain: [
      {
        title: "Commandes WhatsApp",
        url: "/dashboard/whatsapp",
        icon: IconBrandWhatsapp,
        badge: whatsapp?.pending,
      },
      ...(process.env.NEXT_PUBLIC_GALLERY_PREVIEW === "1" ? [{ title: "Galerie du site", url: "/dashboard/gallery", icon: IconCamera }] : []),
      {
        title: "Produits",
        url: "/dashboard/products",
        icon: IconPackage,
      },
      {
        title: "Clients",
        url: "/dashboard/clients",
        icon: IconUsers,
      },
    ],
    navClouds: [
      {
        title: "Capture",
        icon: IconCamera,
        isActive: true,
        url: "#",
        items: [
          {
            title: "Active Proposals",
            url: "#",
          },
          {
            title: "Archived",
            url: "#",
          },
        ],
      },
      {
        title: "Proposal",
        icon: IconFileDescription,
        url: "#",
        items: [
          {
            title: "Active Proposals",
            url: "#",
          },
          {
            title: "Archived",
            url: "#",
          },
        ],
      },
      {
        title: "Prompts",
        icon: IconFileAi,
        url: "#",
        items: [
          {
            title: "Active Proposals",
            url: "#",
          },
          {
            title: "Archived",
            url: "#",
          },
        ],
      },
    ],
  };

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/dashboard">
                <Image
                  src="/logo.png"
                  alt="logo"
                  width={32}
                  height={32}
                  className="object-cover object-center"
                />
                <span className="admin-brand"><strong>Maison Yodi-K</strong><small>Administration</small></span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  );
}
