export default function WelcomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[100] bg-[#FBFBFD] overflow-auto">
      {children}
    </div>
  );
}
