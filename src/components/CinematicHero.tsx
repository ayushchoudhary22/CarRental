"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarDays, ChevronDown, MapPin, Search } from "lucide-react";

interface HeroProps {
  heroImageUrl: string | null;
  pickupDate: string;
  returnDate: string;
  today: string;
}

export function CinematicHero({ heroImageUrl, pickupDate, returnDate, today }: HeroProps) {
  const [pickup, setPickup] = useState(pickupDate);
  const [drop, setDrop] = useState(returnDate);

  return (
    <section className="journey">
      <div className="panorama">
        <Image src={heroImageUrl || "/jaipur.webp"} fill sizes="100vw" preload alt="" />
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 relative">
          <p className="eyebrow">Private car rentals · Jaipur</p>
          <h1>Jaipur, at your<br /><em>own pace.</em></h1>
          <p className="intro">From airport pickups to a road trip across Rajasthan, enjoy a private car with your own driver.</p>
          <Link href="/fleet" className="explore">Explore our fleet <ArrowRight size={18} /></Link>
        </div>
      </div>
      <form className="trip-search" action="/book">
        <label>
          <MapPin />
          <span>Pickup location</span>
          <select name="location">
            <option>Jaipur City</option>
            <option>Jaipur Airport</option>
            <option>Jaipur Junction</option>
          </select>
          <ChevronDown className="chevron" />
        </label>
        <label>
          <CalendarDays />
          <span>Pickup date</span>
          <input type="date" required name="pickup" min={today} value={pickup}
            onChange={({target}) => {
              setPickup(target.value);
              if (target.value > drop) setDrop(target.value);
            }} />
        </label>
        <label>
          <CalendarDays />
          <span>Return date</span>
          <input type="date" required name="drop" min={pickup || today} value={drop}
            onChange={({target}) => setDrop(target.value)} />
        </label>
        <button><Search size={19} />Find a car</button>
      </form>
    </section>
  );
}
