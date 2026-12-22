import React from 'react';
import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'Image Credits | KejaLens',
  description:
    'Photography credits for the images used across KejaLens — sourced from Pexels under the Pexels License.',
};

type Credit = {
  file: string;
  subject: string;
  photographer: string;
  page: string;
};

const groups: { title: string; blurb: string; credits: Credit[] }[] = [
  {
    title: 'Kenyan places',
    blurb: 'Nairobi skylines, the coast and Rift Valley lakes used on our city and page heroes.',
    credits: [
      {
        file: 'hero/nairobi-skyline.jpg',
        subject: 'Nairobi skyline with the KICC tower',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/4242550/',
      },
      {
        file: 'contact/nairobi.jpg',
        subject: 'Aerial view of the Nairobi skyline',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/26898331/',
      },
      {
        file: 'about/hero.jpg',
        subject: 'Nairobi cityscape at dusk, Kenya',
        photographer: 'African Explorer',
        page: 'https://www.pexels.com/photo/15066024/',
      },
      {
        file: 'properties/mombasa.jpg',
        subject: 'Mombasa city centre, Kenya',
        photographer: 'Murad Swaleh',
        page: 'https://www.pexels.com/photo/6839878/',
      },
      {
        file: 'properties/short-stay.jpg',
        subject: 'Mombasa coastal street scene, Kenya',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/27742231/',
      },
      {
        file: 'properties/beach-cottage.jpg',
        subject: 'Boat silhouette at sunset on the Mombasa coast, Kenya',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/silhouette-of-a-man-at-the-back-of-a-boat-5967770/',
      },
      {
        file: 'properties/nakuru.jpg',
        subject: 'Flamingos on a Rift Valley lake in Kenya',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/16073298/',
      },
      {
        file: 'properties/lakeside.jpg',
        subject: 'Pelicans on the shore of Lake Nakuru, Kenya',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/22240851/',
      },
    ],
  },
  {
    title: 'Property imagery',
    blurb:
      'Homes, apartments, land, commercial and industrial photos used for category tiles and demo listings. Listing photos are illustrative — they show the kind of property described, not a specific advertised property.',
    credits: [
      {
        file: 'properties/commercial.jpg',
        subject: 'Contemporary high-rise facade in Nairobi, Kenya',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/facade-of-a-building-with-windows-7519973/',
      },
      {
        file: 'properties/development.jpg',
        subject: 'Construction workers on a scaffold in Nairobi, Kenya',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/construction-workers-on-scaffold-in-nairobi-30661412/',
      },
      {
        file: 'properties/apartment-interior.jpg',
        subject: 'Modern living room interior',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/29012619/',
      },
      {
        file: 'properties/luxury-apartment.jpg',
        subject: 'Luxury apartment living room interior',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/6980724/',
      },
      {
        file: 'properties/serviced-apartment.jpg',
        subject: 'Serviced apartment living and dining interior',
        photographer: 'Pexels contributor',
        page:
          'https://www.pexels.com/photo/dining-table-with-chairs-near-windows-with-curtains-and-couches-7045831/',
      },
      {
        file: 'properties/studio.jpg',
        subject: 'Sunlit studio apartment living room',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/living-room-with-glass-windows-5490363/',
      },
      {
        file: 'properties/modern-house.jpg',
        subject: 'Modern minimalist house exterior',
        photographer: 'Rodrigo Neto',
        page: 'https://www.pexels.com/photo/30484316/',
      },
      {
        file: 'properties/house-exterior.jpg',
        subject: 'Residential house exterior',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/20296321/',
      },
      {
        file: 'properties/townhouse.jpg',
        subject: 'Modern urban apartment buildings',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/31656149/',
      },
      {
        file: 'properties/villa.jpg',
        subject: 'Luxury house exterior',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/8082328/',
      },
      {
        file: 'properties/land.jpg',
        subject: 'Green farm field',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/41369948/',
      },
      {
        file: 'properties/land-field.jpg',
        subject: 'Aerial view of farmland fields',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/13275008/',
      },
      {
        file: 'properties/land-plot.jpg',
        subject: 'Open land plot',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/10546914/',
      },
      {
        file: 'properties/farm-land.jpg',
        subject: 'Woman at work in a lush agricultural field',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/woman-working-on-plantation-18970100/',
      },
      {
        file: 'properties/retail.jpg',
        subject: 'Retail storefront interior',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/5498024/',
      },
      {
        file: 'properties/warehouse.jpg',
        subject: 'Industrial warehouse interior',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/4832564/',
      },
      {
        file: 'about/office.jpg',
        subject: 'Modern office / coworking workspace',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/7651639/',
      },
      {
        file: 'how-it-works/process.jpg',
        subject: 'Professionals working in an office',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/7653461/',
      },
    ],
  },
  {
    title: 'People',
    blurb: 'Black Kenyan and African people imagery used for lifestyle and how-it-works sections.',
    credits: [
      {
        file: 'people/family-home.jpg',
        subject: 'Black African family together',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/30110240/',
      },
      {
        file: 'people/professional-keys.jpg',
        subject: 'Young Black man using his smartphone in a city park',
        photographer: 'Pexels contributor',
        page:
          'https://www.pexels.com/photo/young-black-man-smiling-while-using-smartphone-in-city-park-6146927/',
      },
      {
        file: 'people/agent-meeting.jpg',
        subject: 'Black professional holding a "For Sale" sign outside a building',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/signe-enseigne-architecte-debout-7937749/',
      },
      {
        file: 'people/homeowner-apartment.jpg',
        subject: 'Smiling African woman portrait',
        photographer: 'PICHA Stock',
        page: 'https://www.pexels.com/photo/3894387/',
      },
      {
        file: 'people/woman-phone-city.jpg',
        subject: 'Black African woman using her phone outdoors in the city',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/7735385/',
      },
      {
        file: 'people/professional-outdoor.jpg',
        subject: 'Black African professional standing in a modern urban setting',
        photographer: 'Pexels contributor',
        page: 'https://www.pexels.com/photo/5386419/',
      },
    ],
  },
];

export default function ImageCreditsPage() {
  return (
    <>
      <Navbar />
      <main>
        <section className="bg-background py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h1 className="font-serif text-4xl text-ink mb-4">Image Credits</h1>
            <p className="text-ink-secondary leading-relaxed mb-4">
              Every photograph on KejaLens is self-hosted and sourced from Pexels under the{' '}
              <a
                href="https://www.pexels.com/license/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-medium underline underline-offset-2"
              >
                Pexels License
              </a>
              , which permits commercial use without attribution. We list the source of each
              photo anyway, because crediting photographers is the right thing to do.
            </p>
            <p className="text-ink-secondary leading-relaxed">
              Listing, property and neighbourhood photos are illustrative — they represent the
              type of property or place described and are not photographs of actual advertised
              properties.
            </p>
          </div>
        </section>

        {groups.map((group) => (
          <section key={group.title} className="bg-surface py-16">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <h2 className="font-serif text-3xl text-ink mb-2">{group.title}</h2>
              <p className="text-ink-secondary text-sm leading-relaxed mb-8">{group.blurb}</p>
              <ul className="flex flex-col gap-4">
                {group.credits.map((credit) => (
                  <li
                    key={credit.file}
                    className="bg-white rounded-2xl border border-surface p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-ink">{credit.subject}</p>
                      <p className="text-xs text-ink-secondary">
                        File: apps/web/public/images/{credit.file} · Photo by {credit.photographer}{' '}
                        (Pexels)
                      </p>
                    </div>
                    <a
                      href={credit.page}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary shrink-0"
                    >
                      View photo page
                      <ExternalLink size={14} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </main>
      <Footer />
    </>
  );
}
