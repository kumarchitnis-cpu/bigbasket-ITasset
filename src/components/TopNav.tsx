import { useState, useRef, useEffect, type RefObject } from 'react';
import {
  LayoutDashboard,
  Bot,
  FileText,
  Box,
  Users,
  Archive,
  Activity,
  BadgeCheck,
  CircleDollarSign,
  Bell,
  Settings2,
  XCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { WorkspaceModule, WorkspaceNotification } from '@/lib/types';
import type { AppUser } from '@/lib/api';
import { formatRelativeTime, initials, roleLabel } from '@/lib/format';

type NavGroup = {
  label: string;
  icon: LucideIcon;
  items: { label: WorkspaceModule; icon: LucideIcon; badge?: number }[];
};

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    icon: LayoutDashboard,
    items: [
      { label: 'Dashboard', icon: LayoutDashboard },
      { label: 'AI Assistant', icon: Bot },
      { label: 'Reports', icon: FileText },
    ],
  },
  {
    label: 'Assets & Operations',
    icon: Box,
    items: [
      { label: 'Assets', icon: Box },
      { label: 'Emp Asset Mgmt', icon: Users },
      { label: 'Inventory', icon: Archive },
      { label: 'Inventory History', icon: Activity },
      { label: 'Warranties', icon: BadgeCheck },
      { label: 'Write-Off', icon: CircleDollarSign },
    ],
  },
  {
    label: 'Finance',
    icon: FileText,
    items: [
      { label: 'Invoices', icon: FileText, badge: 0 },
      { label: 'Procurement', icon: Archive },
    ],
  },
  {
    label: 'Administration',
    icon: Settings2,
    items: [
      { label: 'Notifications', icon: Bell, badge: 0 },
      { label: 'User Management', icon: Users },
      { label: 'Settings', icon: Settings2 },
      { label: 'Deleted', icon: XCircle },
    ],
  },
];

const navLabels: Record<WorkspaceModule, string> = {
  Dashboard: 'Dashboard',
  'AI Assistant': 'AI Assistant',
  'User Management': 'User Management',
  Invoices: 'Invoices',
  Assets: 'Assets',
  'Emp Asset Mgmt': 'Employee Assets',
  Inventory: 'Inventory',
  'Inventory History': 'Inventory History',
  Warranties: 'Warranties',
  'Write-Off': 'Write-Off',
  Notifications: 'Notifications',
  Settings: 'Settings',
  Deleted: 'Deleted',
  Reports: 'Reports',
  Procurement: 'Procurement',
};

type TopNavProps = {
  activeTab: WorkspaceModule;
  onNavigate: (tab: WorkspaceModule) => void;
  user: AppUser;
  canManageUsers: boolean;
  canViewDeleted: boolean;
  unreadNotificationCount: number;
  notifications: WorkspaceNotification[];
  onToggleMobileNav: () => void;
  mobileNavOpen: boolean;
  navigationCollapsed: boolean;
  onToggleSidebar: () => void;
  onSearch: (query: string) => void;
  onOpenSearch: () => void;
  searchBoxRef: RefObject<HTMLDivElement>;
  searchQuery: string;
  searchOpen: boolean;
  onOpenNotifications: () => void;
  onCloseNotifications: () => void;
  onSelectNotification: (notification: WorkspaceNotification) => Promise<void>;
  notificationMenuRef: RefObject<HTMLDivElement>;
  onOpenUserMenu: () => void;
  notificationMenuOpen: boolean;
  userMenuOpen: boolean;
  onSignOut: () => void;
};

export function TopNav({
  activeTab,
  onNavigate,
  user,
  canManageUsers,
  canViewDeleted,
  unreadNotificationCount,
  notifications,
  onToggleMobileNav,
  mobileNavOpen,
  navigationCollapsed,
  onToggleSidebar,
  onSearch,
  onOpenSearch,
  searchBoxRef,
  searchQuery,
  searchOpen,
  onOpenNotifications,
  onCloseNotifications,
  onSelectNotification,
  notificationMenuRef,
  onOpenUserMenu,
  notificationMenuOpen,
  userMenuOpen,
  onSignOut,
}: TopNavProps) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [notificationActionError, setNotificationActionError] = useState<string | null>(null);
  const groupRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      let clickedInside = false;
      Object.values(groupRefs.current).forEach((ref) => {
        if (ref?.contains(target)) clickedInside = true;
      });
      if (!clickedInside) setOpenGroup(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const toggleGroup = (label: string) => {
    setOpenGroup(openGroup === label ? null : label);
  };

  const handleGroupItemClick = (tab: WorkspaceModule) => {
    onNavigate(tab);
    setOpenGroup(null);
  };

  const handleNotificationClick = async (notification: WorkspaceNotification) => {
    setNotificationActionError(null);
    try {
      await onSelectNotification(notification);
      onCloseNotifications();
    } catch (error) {
      setNotificationActionError(error instanceof Error ? error.message : 'Could not open this notification.');
    }
  };

  const filteredGroups = navGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.label === 'User Management') return canManageUsers;
      if (item.label === 'Deleted') return canViewDeleted;
      if (item.label === 'Procurement') return true;
      return true;
    }),
  })).filter((group) => group.items.length > 0);
  const headerGroups = filteredGroups.filter((group) => !['Finance', 'Overview', 'Assets & Operations', 'Administration'].includes(group.label));

  return (
    <>
      <header className={`top-nav ${searchOpen ? 'search-open' : ''}`} role="banner">
        <div className="top-nav-inner">
          <div className="top-nav-brand">
            <img className="brand-logo top-nav-logo" src={`${import.meta.env.BASE_URL}images/bigbasket-mark.png`} alt="Bigbasket ITAM logo" />
            <div>
              <div className="brand-name top-nav-brand-name">Bigbasket ITAM</div>
              <div className="brand-subtitle top-nav-brand-subtitle">IT OPERATIONS</div>
            </div>
          </div>

          <button
            type="button"
            className="top-nav-trigger"
            aria-controls="workspace-navigation"
            aria-expanded={mobileNavOpen}
            aria-label={`${mobileNavOpen ? 'Hide' : 'Show'} workspace navigation`}
            onClick={onToggleMobileNav}
          >
            <Menu size={17} aria-hidden="true" />
            <span>Navigation</span>
          </button>

          <nav className="top-nav-menu" aria-label="Main navigation">
            {headerGroups.map((group) => (
              <div key={group.label} className="top-nav-item" ref={(el) => { groupRefs.current[group.label] = el; }}>
                <button
                  type="button"
                  className={`top-nav-dropdown-trigger ${openGroup === group.label ? 'open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={openGroup === group.label}
                  aria-label={`${group.label} menu`}
                  onClick={() => toggleGroup(group.label)}
                >
                  <group.icon size={17} className="top-nav-dropdown-icon" />
                  <span>{group.label}</span>
                  <ChevronDown className={`top-nav-chevron ${openGroup === group.label ? 'open' : ''}`} size={13} />
                </button>
                {openGroup === group.label && (
                  <div className="top-nav-dropdown" role="menu">
                    <div className="top-nav-dropdown-inner">
                      <div className="top-nav-group">
                        <div className="top-nav-group-label">{group.label}</div>
                        <div className="top-nav-grid">
                          {group.items.map((item) => {
                            const isActive = activeTab === item.label;
                            return (
                              <button
                                key={item.label}
                                type="button"
                                role="menuitem"
                                aria-selected={isActive}
                                className={`top-nav-option ${isActive ? 'active' : ''}`}
                                onClick={() => handleGroupItemClick(item.label)}
                              >
                                <span className="top-nav-option-icon">
                                  <item.icon size={15} />
                                </span>
                                <span className="top-nav-option-label">{navLabels[item.label]}</span>
                                {item.badge !== undefined && item.badge > 0 && (
                                  <span className="top-nav-option-badge">{item.badge}</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="top-nav-search-group">
            <div className="global-search-wrap" ref={searchBoxRef}>
              <div className={`global-search ${searchOpen ? 'search-active' : ''}`}>
                <button type="button" className="search-trigger" aria-label="Open workspace search" onClick={onOpenSearch}>
                  <Sparkles size={16} />
                </button>
                <input
                  ref={searchInputRef}
                  value={searchQuery}
                  onFocus={onOpenSearch}
                  onChange={(event) => onSearch(event.target.value)}
                  placeholder="Ask, navigate, or implement..."
                  aria-label="Search workspace"
                  aria-expanded={searchOpen}
                />
                <kbd>Ctrl K</kbd>
                <button
                  type="button"
                  className="search-ai-button"
                  aria-label="Open AI Assistant"
                  title="Open AI Assistant"
                  onClick={() => onNavigate('AI Assistant')}
                >
                  <Sparkles size={16} aria-hidden="true" />
                  <span>AI</span>
                </button>
                {searchQuery && (
                  <button className="search-clear" aria-label="Clear search" onClick={() => { onSearch(''); onOpenSearch(); searchInputRef.current?.focus(); }}>
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="top-nav-actions">
            <div className="notification-menu-wrap" ref={notificationMenuRef}>
              <button
                type="button"
                className="icon-button notification-button"
                aria-label={unreadNotificationCount > 0 ? `Notifications, ${unreadNotificationCount} unread` : 'Notifications'}
                aria-expanded={notificationMenuOpen}
                aria-haspopup="dialog"
                onClick={onOpenNotifications}
              >
                <Bell size={19} />
                {unreadNotificationCount > 0 && (
                  <span className="notification-badge">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>
                )}
              </button>
              {notificationMenuOpen && (
                <div className="notification-popover" role="dialog" aria-label="Recent notifications">
                  <div className="notification-popover-heading">
                    <strong>Notifications</strong>
                    <span>{unreadNotificationCount ? `${unreadNotificationCount} unread` : 'You’re all caught up'}</span>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="notification-popover-empty">You don’t have any notifications yet.</div>
                  ) : (
                    notifications.slice(0, 5).map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        className={`notification-popover-item ${notification.read_at ? '' : 'unread'}`}
                        onClick={() => void handleNotificationClick(notification)}
                      >
                        <strong>{notification.title}</strong>
                        <span>{notification.body}</span>
                        <small>{notification.read_at ? '' : 'Unread · '}{formatRelativeTime(notification.created_at)}</small>
                      </button>
                    ))
                  )}
                  {notificationActionError && <p className="notification-popover-error" role="alert">{notificationActionError}</p>}
                  <button
                    type="button"
                    className="notification-popover-footer"
                    onClick={() => {
                      onCloseNotifications();
                      onNavigate('Notifications');
                    }}
                  >
                    View all notifications <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>

            <div className="user-menu-wrap">
              <button
                className="user-menu-trigger"
                aria-label={`User menu for ${user.full_name}`}
                aria-expanded={userMenuOpen}
                onClick={onOpenUserMenu}
              >
                <span className="avatar avatar-light">{initials(user.full_name)}</span>
                <ChevronDown size={13} />
              </button>
              {userMenuOpen && (
                <div className="user-menu-popover" role="dialog" aria-label="User menu">
                  <div className="user-menu-heading">
                    <strong>{user.full_name}</strong>
                    <span>{user.email}</span>
                    <small>{roleLabel(user.role)}</small>
                  </div>
                  <button onClick={() => { onOpenUserMenu(); onNavigate('Settings'); }}>
                    <Settings2 size={15} /> Account settings
                  </button>
                  {canManageUsers && (
                    <button onClick={() => { onOpenUserMenu(); onNavigate('User Management'); }}>
                      <Users size={15} /> User management
                    </button>
                  )}
                  <button className="user-menu-signout" onClick={onSignOut}>
                    <LogOut size={15} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <aside id="workspace-navigation" className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`} aria-label="Workspace navigation">
        <button className="sidebar-close" onClick={onToggleMobileNav} aria-label="Close navigation menu">
          <X size={18} />
        </button>
        <div className="sidebar-brand">
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}images/bigbasket-mark.png`} alt="Bigbasket ITAM logo" />
          <div className="sidebar-brand-copy">
            <div className="brand-name">Bigbasket ITAM</div>
            <div className="brand-subtitle">{roleLabel(user.role)}</div>
          </div>
          <button
            type="button"
            className="sidebar-collapse"
            onClick={onToggleSidebar}
            aria-label={navigationCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            title={navigationCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          >
            {navigationCollapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Mobile navigation">
          {filteredGroups.map((group) => (
            <section className="nav-group" key={group.label}>
              <div className="nav-section-label">{group.label}</div>
              <div className="main-nav sidebar-nav">
                {group.items.map(({ label, icon: Icon, badge }) => (
                  <button
                    key={label}
                    className={`nav-item ${activeTab === label ? 'active' : ''}`}
                    aria-current={activeTab === label ? 'page' : undefined}
                    onClick={() => { handleGroupItemClick(label); }}
                  >
                    <Icon size={18} />
                    <span>{navLabels[label]}</span>
                    {badge !== undefined && badge > 0 && (
                      <span className="nav-count">{badge}</span>
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-row">
            <div className="avatar avatar-dark">{initials(user.full_name)}</div>
            <div className="profile-copy">
              <strong>{user.full_name}</strong>
              <span>{roleLabel(user.role)}</span>
            </div>
            <button className="more-dots" aria-label="Sign out" onClick={onSignOut}>
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {mobileNavOpen && <button className="navigation-backdrop" aria-label="Close navigation menu" onClick={onToggleMobileNav} />}
    </>
  );
}