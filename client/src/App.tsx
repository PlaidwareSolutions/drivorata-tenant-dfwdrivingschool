import { SchoolTheme } from "@/lib/theme";
import { Switch, Route, Redirect, useLocation, useSearch } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/layout";
import HomePage from "@/pages/home";
import TeenPage from "@/pages/teen";
import TeenEnrollPage from "@/pages/teen-enroll";
import AdultPage from "@/pages/adult";
import AdultEnrollPage from "@/pages/adult-enroll";
import ResourcesPage from "@/pages/resources";
import OnlineCoursesPage from "@/pages/online-courses";
import OnlineCoursesEnrollPage from "@/pages/online-courses-enroll";
import LocationsPage from "@/pages/locations";
import ThankYouPage from "@/pages/thank-you";
import ContactPage from "@/pages/contact";
import RoadTestPage from "@/pages/road-test";
import PackagesPage from "@/pages/packages";
import TestimonialsPage from "@/pages/testimonials";
import AboutPage from "@/pages/about";
import SchedulePage from "@/pages/schedule";
import PoliciesPage from "@/pages/policies";
import AccountHomePage from "@/pages/account/home";
import AccountSignInPage from "@/pages/account/sign-in";
import AccountLessonsPage from "@/pages/account/lessons";
import AccountPaymentsPage from "@/pages/account/payments";
import AccountShopPage from "@/pages/account/shop";
import NotFound from "@/pages/not-found";
import { trackPageView } from "@/lib/analytics";
import { routeMeta } from "@shared/route-meta";

function EnrollRedirect() {
  const [, navigate] = useLocation();
  const search = useSearch();
  useEffect(() => {
    navigate("/teen/enroll" + (search ? "?" + search : ""), { replace: true });
  }, [navigate, search]);
  return null;
}

function Router() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    // The server renders each route's <title>; keep it right on SPA navigation.
    document.title = routeMeta(location).meta.title;
    trackPageView(location);
  }, [location]);

  return (
    <Layout>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/teen" component={TeenPage} />
        <Route path="/teen/enroll" component={TeenEnrollPage} />
        <Route path="/adult" component={AdultPage} />
        <Route path="/adult/enroll" component={AdultEnrollPage} />
        <Route path="/road-test" component={RoadTestPage} />
        <Route path="/resources" component={ResourcesPage} />
        <Route path="/online-courses" component={OnlineCoursesPage} />
        <Route path="/online-courses/enroll" component={OnlineCoursesEnrollPage} />
        <Route path="/locations" component={LocationsPage} />
        <Route path="/thank-you" component={ThankYouPage} />
        <Route path="/contact" component={ContactPage} />
        <Route path="/packages" component={PackagesPage} />
        <Route path="/testimonials" component={TestimonialsPage} />
        <Route path="/about" component={AboutPage} />
        <Route path="/schedule" component={SchedulePage} />
        <Route path="/policies" component={PoliciesPage} />
        <Route path="/account" component={AccountHomePage} />
        <Route path="/account/sign-in" component={AccountSignInPage} />
        <Route path="/account/lessons" component={AccountLessonsPage} />
        <Route path="/account/payments" component={AccountPaymentsPage} />
        <Route path="/account/shop" component={AccountShopPage} />
        {/* Redirects from retired routes */}
        <Route path="/enroll"><EnrollRedirect /></Route>
        <Route path="/how-it-works"><Redirect to="/" /></Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <SchoolTheme />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
