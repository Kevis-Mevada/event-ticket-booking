import { Calendar, LogOut, Menu, ShieldCheck, Ticket, User as UserIcon } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setSheetOpen(false);
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
      isActive
        ? "bg-primary/10 text-primary"
        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
    );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to={isAuthenticated ? "/" : "/login"}
          className="flex items-center gap-2.5 text-foreground"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Ticket className="size-4" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight">Stub &amp; Stage</span>
        </Link>

        {isAuthenticated && user ? (
          <>
            <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
              <NavLink to="/" end className={navLinkClass}>
                <Calendar className="size-4" aria-hidden="true" />
                Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                <Ticket className="size-4" aria-hidden="true" />
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Box Office
                </NavLink>
              )}
            </nav>

            <div className="hidden items-center gap-2 md:flex">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <UserIcon className="size-4" aria-hidden="true" />
                    <span>{user.username}</span>
                    {isAdmin && (
                      <Badge variant="secondary" className="ml-1 text-[10px]">
                        Admin
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    {user.email || user.username}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                    <LogOut className="mr-2 size-4" aria-hidden="true" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="md:hidden">
              <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Open navigation menu"
                  >
                    <Menu className="size-4" aria-hidden="true" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-72">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2">
                      <Ticket className="size-4 text-primary" aria-hidden="true" />
                      Stub &amp; Stage
                    </SheetTitle>
                    <SheetDescription>
                      Signed in as {user.username}
                      {isAdmin ? " (Admin)" : ""}
                    </SheetDescription>
                  </SheetHeader>
                  <nav
                    aria-label="Mobile navigation"
                    className="mt-6 flex flex-col gap-2"
                  >
                    <NavLink
                      to="/"
                      end
                      className={navLinkClass}
                      onClick={() => setSheetOpen(false)}
                    >
                      <Calendar className="size-4" aria-hidden="true" />
                      Events
                    </NavLink>
                    <NavLink
                      to="/bookings"
                      className={navLinkClass}
                      onClick={() => setSheetOpen(false)}
                    >
                      <Ticket className="size-4" aria-hidden="true" />
                      My Bookings
                    </NavLink>
                    {isAdmin && (
                      <NavLink
                        to="/admin"
                        className={navLinkClass}
                        onClick={() => setSheetOpen(false)}
                      >
                        <ShieldCheck className="size-4" aria-hidden="true" />
                        Box Office
                      </NavLink>
                    )}
                    <Button
                      variant="outline"
                      className="mt-4 justify-start gap-2"
                      onClick={handleLogout}
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      Sign out
                    </Button>
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/register">Register</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
