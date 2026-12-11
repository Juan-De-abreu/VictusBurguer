const FooterPersonal = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border/70 px-4 py-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="font-medium text-foreground">Victus Burguer · Panel interno</p>
        <p>© {year} · Solo para el equipo</p>
      </div>
    </footer>
  );
};

export default FooterPersonal;
