import { toHashtag } from "../keywords";
import type { Post } from "../types";
import type { SourceProvider } from "./types";

/**
 * Fictional posts so the app can be demoed offline and the whole flow can be
 * tested without the network. The `example.social` domain does not exist.
 */
interface SamplePost {
  handle: string;
  name: string;
  hoursAgo: number;
  tags: string[];
  text: string;
}

const SAMPLE_POSTS: SamplePost[] = [
  {
    handle: "maya_r",
    name: "Maya R.",
    hoursAgo: 2,
    tags: ["newbaby", "pregnant"],
    text: "We're expecting! 20 weeks today and I can't stop smiling. Nursery planning officially begins this weekend. #pregnant #newbaby",
  },
  {
    handle: "dan_the_dad",
    name: "Dan",
    hoursAgo: 5,
    tags: ["newbaby", "newdad"],
    text: "Our newborn is 3 days old and we are running on coffee and love. Any tips on getting him to sleep longer than 90 minutes? #newbaby #newdad",
  },
  {
    handle: "keys_and_coffee",
    name: "Priya S.",
    hoursAgo: 9,
    tags: ["firsthome", "homebuying"],
    text: "We just closed on our first house!! Keys in hand, can't believe it's real. Now to get through the mortgage paperwork and all the grown-up stuff. #firsthome",
  },
  {
    handle: "tomas_moves",
    name: "Tomás",
    hoursAgo: 14,
    tags: ["househunting", "homebuying"],
    text: "Day 40 of house hunting in Austin. Offers keep falling through. #househunting #homebuying",
  },
  {
    handle: "quiet_harbor",
    name: "J.",
    hoursAgo: 20,
    tags: ["grief"],
    text: "My dad passed away last week. Still can't believe it. Trying to sort through paperwork while grieving. #grief",
  },
  {
    handle: "rise_and_bake",
    name: "Alana",
    hoursAgo: 26,
    tags: ["smallbusiness", "startup"],
    text: "I quit my job to start my own bakery. Opening day is Saturday and I'm terrified and thrilled. #smallbusiness #startup",
  },
  {
    handle: "two_person_studio",
    name: "Chris & Lee",
    hoursAgo: 30,
    tags: ["startup"],
    text: "We launched our company today after two years of side-project nights. Small team, big plans. #startup",
  },
  {
    handle: "tiny_threads_shop",
    name: "Tiny Threads",
    hoursAgo: 3,
    tags: ["newbaby", "sale", "baby", "deals", "mom", "shop"],
    text: "Shop now! 50% off all baby clothes, use code BABY50. Link in bio #newbaby #sale #baby #deals #mom #shop",
  },
  {
    handle: "nursery_ideas",
    name: "Nursery Ideas",
    hoursAgo: 7,
    tags: ["newbaby"],
    text: "Paint colour ideas for a baby boy's room? Sage green is trending this season. #newbaby",
  },
];

const toPost = (sample: SamplePost, index: number, term: string): Post => ({
  id: `sample:${index}`,
  source: "sample",
  author: `@${sample.handle}@example.social`,
  authorName: sample.name,
  text: sample.text,
  url: `https://example.social/@${sample.handle}/${1000 + index}`,
  createdAt: new Date(Date.now() - sample.hoursAgo * 3_600_000).toISOString(),
  matchedTerm: term,
});

export const sampleProvider: SourceProvider = {
  id: "sample",
  label: "Sample data",

  async search(terms) {
    return SAMPLE_POSTS.flatMap((sample, index) => {
      const term = terms.find(
        (candidate) =>
          sample.tags.includes(toHashtag(candidate)) ||
          sample.text.toLowerCase().includes(candidate),
      );
      return term ? [toPost(sample, index, term)] : [];
    });
  },
};
