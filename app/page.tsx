import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/dal";

import { Grain, FlourishDivider } from "@/components/landing/decorations";
import { LandingTopNav } from "@/components/landing/top-nav";
import { LandingHero } from "@/components/landing/hero";
import { FeatureSpread } from "@/components/landing/feature-spread";
import { HowItWorks } from "@/components/landing/how-it-works";
import { PrivacyBlock } from "@/components/landing/privacy-block";
import { FinalCta } from "@/components/landing/final-cta";
import { LandingFooter } from "@/components/landing/footer";
import {
  MockActivity,
  MockChart,
  MockChat,
  MockJournal,
} from "@/components/landing/mocks";

export default async function HomePage() {
  // If you're already signed in, the landing page isn't for you.
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-stone-50 text-stone-900 dark:bg-[#0c100e] dark:text-stone-100">
      <Grain />
      <LandingTopNav />

      <main className="flex flex-1 flex-col">
        <LandingHero />

        <FlourishDivider />

        <FeatureSpread
          number="/ 01"
          kicker="Journal"
          title={
            <>
              Write today.
              <br />
              Notice yourself{" "}
              <em className="italic text-emerald-800 dark:text-emerald-300">
                tomorrow
              </em>
              .
            </>
          }
          body={
            <>
              Every entry quietly picks up a summary, mood tags, and keywords —
              automatically, in the background. The structure is for noticing
              patterns, not policing them.
            </>
          }
          visual={<MockJournal />}
        />

        <FeatureSpread
          flip
          number="/ 02"
          kicker="Memory · RAG"
          title={
            <>
              A friend that{" "}
              <em className="italic text-emerald-800 dark:text-emerald-300">
                actually
              </em>{" "}
              remembers.
            </>
          }
          body={
            <>
              Conversations pull from your past entries, your recent moods, and
              the things you&apos;ve explicitly asked the assistant to remember.
              Less repeating yourself. More feeling heard.
            </>
          }
          visual={<MockChat />}
        />

        <FeatureSpread
          number="/ 03"
          kicker="Patterns"
          title={
            <>
              See your weeks
              <br />
              before you live
              <br />
              through them{" "}
              <em className="italic text-emerald-800 dark:text-emerald-300">
                again
              </em>
              .
            </>
          }
          body={
            <>
              Mood distributions, journaling cadence, completed wellness
              activities. The dashboard surfaces what you&apos;d miss
              day-to-day.
            </>
          }
          visual={<MockChart />}
        />

        <FeatureSpread
          flip
          number="/ 04"
          kicker="Activities"
          title={
            <>
              Small acts.
              <br />
              <em className="italic text-emerald-800 dark:text-emerald-300">
                Right
              </em>{" "}
              when you need them.
            </>
          }
          body={
            <>
              When you&apos;re tired or stressed, the model picks activities
              that match. Mark one done. It factors into next week&apos;s view.
            </>
          }
          visual={<MockActivity />}
        />

        <FlourishDivider />

        <HowItWorks />

        <FlourishDivider />

        <PrivacyBlock />

        <FlourishDivider />

        <FinalCta />
      </main>

      <LandingFooter />
    </div>
  );
}
