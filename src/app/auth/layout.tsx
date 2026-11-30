import React from "react";

const AuthLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <div className="flex min-h-screen">
      <div className={`flex w-full flex-col`}>
        <main className={`flex grow flex-col bg-[#FAFAFA]`}>{children}</main>
      </div>
    </div>
  );
};

export default AuthLayout;
