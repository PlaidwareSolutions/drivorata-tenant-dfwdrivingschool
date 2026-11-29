// DFW-0: page photos. These are stock photos until DFW Driving School sends
// its own; swap a URL (or import a file from attached_assets) to replace one.
// Location photos are keyed by the location's ID in Drivorata, not its name.

const stock = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

export const IMAGES = {
  featuresBackground: stock("1568605117036-5fe5e7bab0b7", 1920),
  drivingLesson: stock("1544636331-e26879cd4d9b"),
  teen: stock("1544636331-e26879cd4d9b", 1920),
  adult: stock("1503376780353-7e6692767b70", 1920),
  onlineCourses: stock("1503376780353-7e6692767b70", 1920),
  roadTest: stock("1558618666-fcd25c85cd64"),
  instructorLed: stock("1544636331-e26879cd4d9b"),
  continuingEducation: stock("1503376780353-7e6692767b70"),
  stateImpact: stock("1558618666-fcd25c85cd64"),
};

/** Photo per location ID (from /api/school). Locations without one show a plain cover. */
export const LOCATION_PHOTOS: Record<number, string> = {};
