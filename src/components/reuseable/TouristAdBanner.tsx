import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const touristAdUrl = "https://tourist.com/p/120732?s=website";

const TouristAdSmallBanner = () => {
  return (
    <Link
      href={touristAdUrl}
      target="_blank"
      about="Tourist Partnership Ads Link"
      className="w-auto p-2.5 flex space-x-2 bg-sec-bg rounded-lg cursor-pointer hover:bg-card-bg"
    >
      <div className="w-9 min-w-9 h-9 rounded-sm overflow-hidden relative">
        <Image
          src={"/assets/images/ads/tourist-logo.png"}
          alt="tourist.com logo"
          fill
          sizes="256px"
          loading="lazy"
          className="object-cover"
        />
      </div>

      <div>
        <div className="flex justify-between space-x-2">
          <h3 className="text-pri-text text-sm font-semibold">
            Tourist Friendly
          </h3>

          <ArrowUpRight size={16} color="#01c0a6" strokeWidth={1.3} />
        </div>
        <p className="text-sec-text">Get up to 20% off with Tourist Card</p>
      </div>
    </Link>
  );
};

export { TouristAdSmallBanner };
