export default function PortalLoading() {
  return (
    <div className="min-h-screen bg-[#F4F7FB] p-6 lg:pl-64">
      <div className="mx-auto max-w-[1400px] space-y-5 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-slate-200/80" />
        <div className="h-40 w-full rounded-2xl bg-slate-200/70" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
        </div>
        <div className="h-64 w-full rounded-2xl bg-white border border-slate-200/80" />
      </div>
    </div>
  );
}
