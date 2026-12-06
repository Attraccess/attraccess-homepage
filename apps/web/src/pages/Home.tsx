import { Hero } from '../sections/Hero';
import { Story } from '../sections/Story';
import { Devices } from '../sections/Devices';
import { Companion } from '../sections/Companion';
import { Integrations } from '../sections/Integrations';
import { TapDemo } from '../sections/TapDemo';
import { Newsletter } from '../sections/Newsletter';
import { Faq, FinalCta, Pricing, Trust } from '../sections/Closing';
import { SmallTeam, UseCases } from './UseCase';

export function HomePage() {
  return (
    <>
      <Hero />
      <UseCases />
      <Story />
      <Devices />
      <Companion />
      <Integrations />
      <TapDemo />
      <Trust />
      <SmallTeam />
      <Pricing />
      <Faq />
      <Newsletter />
      <FinalCta />
    </>
  );
}
