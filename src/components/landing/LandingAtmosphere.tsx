export function LandingAtmosphere() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-0 overflow-hidden"
    >
      {/* Single background — navy + stars + glow baked into one layer */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: '#0b1223',
          backgroundImage: `
            radial-gradient(ellipse 60% 40% at 50% 0%, rgba(59,130,246,0.13) 0%, transparent 60%),
            radial-gradient(circle, rgba(255,255,255,0.45) 1px, transparent 1px),
            radial-gradient(circle, rgba(255,255,255,0.25) 1px, transparent 1px)
          `,
          backgroundSize: '100% 100%, 160px 160px, 100px 100px',
          backgroundPosition: '0 0, 0 0, 50px 30px',
        }}
      />
    </div>
  );
}
