import { Link } from "react-router-dom";
import { preloadLandingPage } from "@/lib/landingPage";

function warmLandingPage() {
  void preloadLandingPage().catch(() => {});
}

export default function LandingLink({ onFocus, onPointerEnter, onPointerDown, ...props }) {
  return (
    <Link
      {...props}
      to="/"
      onFocus={(event) => {
        onFocus?.(event);
        warmLandingPage();
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        warmLandingPage();
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        warmLandingPage();
      }}
    />
  );
}
