export function HeroFallbackPoster() {
  return (
    <div
      aria-label="MacBook Pro Space Black preview"
      className="h-full w-full flex items-center justify-center bg-[#070707] p-6"
    >
      <div className="w-full max-w-xl mx-auto flex flex-col items-center">
        {/* Space Black Lid Bezel + Camera Notch + Clean White Screen */}
        <div className="w-full aspect-[16/10] bg-[#141416] rounded-t-xl p-2 sm:p-2.5 border border-[#2a2a2c] flex flex-col">
          <div className="relative flex-1 bg-white rounded-md overflow-hidden">
            <div
              aria-hidden="true"
              className="mx-auto w-20 sm:w-28 h-2.5 sm:h-3 bg-black rounded-b-md"
            />
          </div>
        </div>

        {/* Space Black Aluminum Base Lip */}
        <div className="w-[108%] h-2.5 bg-[#2a2a2c] border-t border-[#3b3c40] rounded-b-md" />
      </div>
    </div>
  );
}
