/** @type {import('next').NextConfig} */
const nextConfig = {
    env: {
        // URL бэкенда
        API_URL: process.env.API_URL || "http://localhost:8000/api"
    },
    // output: 'export',
    // images: {
    //     unoptimized: true,
    //   },
};

export default nextConfig;