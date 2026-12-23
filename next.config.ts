import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Old customer/host URLs (one account now) keep working.
  async redirects() {
    return [
      {
        source: "/customer/bookings/:id",
        destination: "/dashboard/bookings/:id",
        permanent: false,
      },
      { source: "/customer/:path*", destination: "/dashboard/renting", permanent: false },
      { source: "/host/bookings/:id", destination: "/dashboard/bookings/:id", permanent: false },
      { source: "/host/payouts", destination: "/dashboard/payouts", permanent: false },
      { source: "/host/kyc", destination: "/dashboard/identity", permanent: false },
      { source: "/host/vehicles/new", destination: "/dashboard/my-cars/new", permanent: false },
      { source: "/host/:path*", destination: "/dashboard/my-cars", permanent: false },
      { source: "/admin/kyc", destination: "/admin/approvals", permanent: false },
      { source: "/booking/request", destination: "/vehicles", permanent: false },
      { source: "/booking/confirm", destination: "/dashboard/renting", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
