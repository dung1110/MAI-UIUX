export function HorizonSphere() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-1/2 z-0 -translate-x-1/2 translate-y-[18%]"
      style={{ width: 'min(150vw, 2200px)' }}
    >
      {/* Single sphere — gradient only, no box-shadow */}
      <div className="relative mx-auto" style={{ paddingBottom: '52%' }}>
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(96,165,250,0.45) 0%, rgba(37,99,235,0.3) 15%, rgba(30,58,95,0.6) 40%, rgba(10,20,40,0.9) 65%, #0b1223 100%)',
          }}
        />
      </div>
    </div>
  );
}
