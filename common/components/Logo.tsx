import Image from "next/image";
import klarTravelsLogo from "../assets/logos/klar-travels-logo.png";
import visaworxLogo from "../assets/logos/visaworx-logo.png";

type LogoProps = {
  kind?: "visaworx" | "klar";
  className?: string;
};

export function Logo({ kind = "visaworx", className = "" }: LogoProps) {
  const image = kind === "visaworx" ? visaworxLogo : klarTravelsLogo;

  return (
    <Image
      src={image}
      alt={kind === "visaworx" ? "Visaworx" : "Klar Travels"}
      className={className}
      priority={kind === "visaworx"}
    />
  );
}
