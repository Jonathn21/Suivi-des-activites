import React from "react";
import { Menu } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SidebarTrigger } from "@/components/ui/sidebar";
import HeaderNotifications from "./HeaderNotifications";
import UserMenu from "./UserMenu";

const Header = () => {
  return (
    <header className="flex justify-between items-center p-2 sm:p-3 md:p-4 border-b border-topbar-border bg-topbar sticky top-0 z-50 shadow-sm">
      <div className="flex items-center">
        <SidebarTrigger className="mr-2 sm:mr-3 md:mr-4">
          <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
        </SidebarTrigger>
        
      </div>
      <div className="flex items-center space-x-1 sm:space-x-2 md:space-x-3">
        
        <HeaderNotifications />
        <UserMenu />
      </div>
    </header>
  );
};

export default Header;