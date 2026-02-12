import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Function to check if user is authenticated based on cookies/tokens
function isAuthenticated(request: NextRequest): boolean {
  // Check for authentication token in cookies
  const token = request.cookies.get('token')?.value;
  const userData = request.cookies.get('userData')?.value;
  
  // Validate that we have both token and session data
  if (!token || !userData) {
    return false;
  }
  
  // Additional validation could be added here:
  // - JWT token validation
  // - Session expiration check
  // - Token format validation
  
  return true;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Allow static files and public pages
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname === "/" ||
    pathname === "/admin/login"
  ) {
    return NextResponse.next();
  }

  // Check authentication for protected routes
  const isLoggedIn = isAuthenticated(request);

  // Redirect unauthenticated users to home page
  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/user/:path*", 
    "/profile/:path*", 

  ], // Paths to protect
};
