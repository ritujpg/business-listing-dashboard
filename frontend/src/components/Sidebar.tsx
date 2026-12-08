import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Globe2,
  LayoutDashboard,
  ListFilter,
  MapPin,
  Settings,
  Tags,
  X,
} from "lucide-react";

export type NavSection =
  | "overview"
  | "listings"
  | "sources"
  | "cities"
  | "categories"
  | "settings";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "listings", label: "Browse Listings", icon: ListFilter },
  { id: "sources", label: "Listings by Source", icon: Globe2 },
  { id: "cities", label: "Explore by City", icon: MapPin },
  { id: "categories", label: "Businesses by Category", icon: Tags },
  { id: "settings", label: "Preferences", icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const renderNavList = (isCollapsed: boolean) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            title={isCollapsed ? item.label : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              isActive
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            } ${isCollapsed ? "justify-center px-2" : ""}`}
          >
            <Icon className="w-4.5 h-4.5 shrink-0" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile slide-over sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Mobile navigation"
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
              <Building2 className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                Business Listing
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                Analytics Dashboard
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
        {renderNavList(false)}
      </aside>

      {/* Desktop persistent dark navy sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-slate-900 text-slate-100 border-r border-slate-800 transition-[width] duration-200 ${
          collapsed ? "w-18" : "w-64"
        }`}
        aria-label="Sidebar navigation"
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
              <Building2 className="w-4.5 h-4.5 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  Business Listing
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  Analytics Dashboard
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderNavList(collapsed)}

        {!collapsed && (
          <div className="px-4 py-3 border-t border-slate-800 text-[11px] text-slate-400">
            <p className="font-medium text-slate-300">Honeybee Business Directory</p>
            <p>Business insights for every market</p>
          </div>
        )}
      </aside>
    </>
  );
}
