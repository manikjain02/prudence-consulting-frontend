const layout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1">
        <main className="flex grow flex-col bg-[#FFFFFF] px-6 py-3.5">
          {children}
        </main>
      </div>
    </div>
  );
};

export default layout;
