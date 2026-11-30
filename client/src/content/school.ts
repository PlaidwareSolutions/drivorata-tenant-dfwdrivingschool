// DFW-0: DFW Driving School's own copy. Draft wording, to be confirmed by
// the school; names, phones, addresses and prices come from the API.

/**
 * Last resort only, for when the locations API can't be reached. Each
 * location's phone normally comes from the API (components/location-phones.tsx).
 * Left empty until DFW confirms its numbers, so the site never shows a wrong one.
 */
export const FALLBACK_LOCATION_PHONES: Array<{ id: string; label: string; phone: string }> = [];

export const TAGLINE = "Confident Drivers Start Here";

export const HERO_SUBTITLE = "TDLR-approved driver education in Plano and Frisco. Patient instructors, flexible lesson times, and teen and adult programs from permit to road test.";

// Mission and vision as they appear on dfwdrivingschool.com.
export const ABOUT_MISSION = `We always train to the best of our abilities. We teach new drivers their responsibilities behind the wheel and the safety habits they need every time they drive. Our aim is to develop safe and responsible drivers.`;

export const ABOUT_VISION = `We aim to train responsible drivers and build safer roads for every Texan. We want every student to learn why road safety matters and to drive safely at every turn.`;

export const ABOUT_STORY = `DFW Driving School teaches students from our Plano and Frisco East locations, with a third location on the way. We offer teen drivers ed, adult permit classes, driving lessons and DPS road tests, so families can do everything with one school.`;
