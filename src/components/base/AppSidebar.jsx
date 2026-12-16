import React, {useState} from "react";
import {NavLink, useLocation, useNavigate} from "react-router";
import {useAtomValue, useSetAtom} from "jotai";
import {BookOpen, ChevronRight, Compass, History, PanelLeft, Settings} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar.jsx";
import {categoriesAtom} from "@/store/settings.js";
import {activeShelfAtom, libraryShelfAtom} from "@/store/library.js";
import {cn} from "@/lib/utils";
import markUrl from "@/assets/mark.png";

const NAV = [
  {title: "Browse", url: "/browse", icon: Compass},
  {title: "History", url: "/history", icon: History},
];

/** Dokusho's mark: the app icon tile (cream ど on orange). */
export const Mark = ({className = "size-7"}) => (
  <img src={markUrl} alt="" draggable={false} className={`shrink-0 select-none ${className}`}/>
);

export function AppSidebar() {
  const {pathname} = useLocation();
  const navigate = useNavigate();
  const {toggleSidebar, state} = useSidebar();
  const categories = useAtomValue(categoriesAtom);
  const activeShelf = useAtomValue(activeShelfAtom);
  const setShelf = useSetAtom(libraryShelfAtom);
  const onLibrary = pathname === "/";
  const [shelvesOpen, setShelvesOpen] = useState(onLibrary);
  const shelvesShown = shelvesOpen && state === "expanded"; // the rail hides the shelf list

  const isActive = (url) => pathname.startsWith(url);
  // First click goes to Library and opens its shelves; on Library it folds them.
  const openLibrary = () => {
    if (onLibrary && state === "expanded") return setShelvesOpen(open => !open);
    navigate("/");
    setShelvesOpen(true);
  };
  const openShelf = (id) => {
    setShelf(id);
    if (!onLibrary) navigate("/");
  };
  const shelves = [{id: "continue", name: "Continue"}, ...categories];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 pt-5 pb-6">
        <div className="flex items-center gap-2.5 px-1">
          <Mark/>
          <span className="text-lg font-black tracking-tight text-foreground group-data-[collapsible=icon]:hidden">Dokusho</span>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-1">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                {/* With the shelves open, the current shelf carries the negative and Library only turns bold. */}
                <SidebarMenuButton
                  isActive={onLibrary && !shelvesShown}
                  tooltip="Library"
                  onClick={openLibrary}
                  aria-expanded={shelvesOpen}
                  className={cn(onLibrary && shelvesShown && "font-bold text-sidebar-accent-foreground")}
                >
                  <BookOpen/>
                  <span>Library</span>
                  <ChevronRight className={cn("ml-auto !size-3.5 text-dim transition-transform duration-200", shelvesOpen && "rotate-90")}/>
                </SidebarMenuButton>
                <div
                  inert={shelvesOpen ? undefined : ""}
                  className={cn("grid transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]", shelvesOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
                >
                  <div className="overflow-hidden">
                    <SidebarMenuSub className="mt-1 mb-1">
                      {shelves.map(shelf => (
                        <SidebarMenuSubItem key={shelf.id}>
                          <SidebarMenuSubButton asChild isActive={onLibrary && activeShelf === shelf.id}>
                            <button type="button" onClick={() => openShelf(shelf.id)} className="w-full text-meta">
                              <span>{shelf.name}</span>
                            </button>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </div>
                </div>
              </SidebarMenuItem>
              {NAV.map(item => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
                    <NavLink to={item.url}>
                      <item.icon/>
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-2 pb-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isActive("/settings")} tooltip="Settings">
              <NavLink to="/settings">
                <Settings/>
                <span>Settings</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={toggleSidebar} tooltip={state === "expanded" ? "Collapse sidebar" : "Expand sidebar"}>
              <PanelLeft/>
              <span>Collapse</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export default AppSidebar;
