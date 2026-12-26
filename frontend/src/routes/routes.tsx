import { Navigate, Route, Routes, useLocation } from 'react-router';
import AppHistoryTracker from '../navigation/AppHistoryTracker';
import PublicPageTracker from '../navigation/PublicPageTracker';
import { toCurrentPath } from '../navigation/appHistory';
import { Suspense } from 'react';
import Loader from '../components/loader/Loader.tsx';
import AppLayout from '../layouts/AppLayout.tsx';
import StandaloneLayout from '../layouts/StandaloneLayout.tsx';
import ProtectedRoute from '../components/protected-route/ProtectedRoute.tsx';
import AuthRoute from '../components/auth-route/AuthRoute.tsx';
import RouteErrorBoundary from '../components/route-error-boundary/RouteErrorBoundary.tsx';
import { ENV } from '../config/env';
import { lazyPage } from '../utils/lazyPage';

const LandingPage = lazyPage(() => import('../pages/landing/LandingPage.tsx'));
const HomePage = lazyPage(() => import('../pages/home/HomePage.tsx'));
const LoginPage = lazyPage(() => import('../pages/auth/LoginPage.tsx'));
const RegisterPage = lazyPage(() => import('../pages/auth/RegisterPage.tsx'));
const ForgotPasswordPage = lazyPage(() => import('../pages/auth/ForgotPasswordPage.tsx'));
const ResetPasswordPage = lazyPage(() => import('../pages/auth/ResetPasswordPage.tsx'));
const ProfilePage = lazyPage(() => import('../pages/profile/ProfilePage.tsx'));
const CategoriesPage = lazyPage(() => import('../pages/categories/CategoriesPage.tsx'));
const CategoryDetailsPage = lazyPage(() => import('../pages/categories/category-details/CategoryDetailsPage.tsx'));
const BudgetsPage = lazyPage(() => import('../pages/budgets/BudgetsPage.tsx'));
const BudgetDetailsPage = lazyPage(() => import('../pages/budgets/budget-details/BudgetDetailsPage.tsx'));
const InsightsPage = lazyPage(() => import('../pages/insights/InsightsPage.tsx'));
const TrendDetailsPage = lazyPage(() => import('../pages/insights/trend-details/TrendDetailsPage.tsx'));
const ChallengeDetailsPage = lazyPage(() => import('../pages/insights/challenge-details/ChallengeDetailsPage.tsx'));
const SettingsPage = lazyPage(() => import('../pages/settings/SettingsPage.tsx'));
const AccountPage = lazyPage(() => import('../pages/settings/account/AccountPage.tsx'));
const ConnectedAppsPage = lazyPage(() => import('../pages/settings/connected-apps/ConnectedAppsPage.tsx'));
const SettingsCategoriesPage = lazyPage(() => import('../pages/settings/categories/CategoriesPage.tsx'));
const ConnectedAppsGuidePage = lazyPage(() => import('../pages/settings/connected-apps/guide/ConnectedAppsGuidePage.tsx'));
const PaymentTypePage = lazyPage(() => import('../pages/settings/payment-type/PaymentTypePage.tsx'));
const RecurringExpensesPage = lazyPage(() => import('../pages/settings/recurring-expenses/RecurringExpensesPage.tsx'));
const DisplayCurrencyPage = lazyPage(() => import('../pages/settings/display-currency/DisplayCurrencyPage.tsx'));
const LanguagePage = lazyPage(() => import('../pages/settings/language/LanguagePage.tsx'));

const ChatbotGuidePage = lazyPage(() => import('../pages/chatbot-guide/ChatbotGuidePage.tsx'));
const PrivacyPolicyPage = lazyPage(() => import('../pages/privacy-policy/PrivacyPolicyPage.tsx'));
const TermsOfServicePage = lazyPage(() => import('../pages/terms-of-service/TermsOfServicePage.tsx'));
const LegalAcceptancePage = lazyPage(() => import('../pages/legal-acceptance/LegalAcceptancePage.tsx'));

const GroupsPage = lazyPage(() => import('../pages/groups/GroupsPage.tsx'));
const GroupDetailsPage = lazyPage(() => import('../pages/groups/group-details/GroupDetailsPage.tsx'));
const JoinGroupPage = lazyPage(() => import('../pages/join-group/JoinGroupPage.tsx'));

const OAuthConsentPage = lazyPage(() => import('../pages/oauth-consent/OAuthConsentPage.tsx'));
const OAuthErrorPage = lazyPage(() => import('../pages/oauth-error/OAuthErrorPage.tsx'));

/** Opens an old address of the Trends section where it is now, in the same history entry. */
function MovedToInsights() {
  const { pathname, search, hash, state } = useLocation();

  return <Navigate to={{ pathname: toCurrentPath(pathname), search, hash }} state={state} replace/>;
}

function AppRoutes() {
  return (
    <>
      <AppHistoryTracker/>
      <PublicPageTracker/>
      <RouteErrorBoundary>
        <Suspense fallback={<Loader/>}>
          <Routes>
            <Route path="/trends/*" element={<MovedToInsights/>}/>

            <Route element={<StandaloneLayout/>}>
              {ENV.LEGAL_COMPLIANCE_ENABLED && (
                <>
                  <Route path="/privacy-policy" element={<PrivacyPolicyPage/>}/>
                  <Route path="/terms-of-service" element={<TermsOfServicePage/>}/>
                </>
              )}

              <Route path="/mk?/connect-chatbot" element={<ChatbotGuidePage/>}/>
              <Route path="/oauth/error" element={<OAuthErrorPage/>}/>

              <Route element={<AuthRoute/>}>
                <Route path="/mk?" element={<LandingPage/>}/>
                <Route path="/login" element={<LoginPage/>}/>
                <Route path="/register" element={<RegisterPage/>}/>
                <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
                <Route path="/reset-password" element={<ResetPasswordPage/>}/>
              </Route>
            </Route>

            <Route element={<ProtectedRoute/>}>
              <Route element={<StandaloneLayout/>}>
                {ENV.LEGAL_COMPLIANCE_ENABLED && (
                  <Route path="/legal-acceptance" element={<LegalAcceptancePage/>}/>
                )}

                <Route path="/oauth/consent" element={<OAuthConsentPage/>}/>
                <Route path="/join/:code" element={<JoinGroupPage/>}/>
              </Route>

              <Route element={<AppLayout/>}>
                <Route path="/home" element={<HomePage/>}/>
                <Route path="/groups" element={<GroupsPage/>}/>
                <Route path="/groups/:groupId" element={<GroupDetailsPage/>}/>
                <Route path="/categories" element={<CategoriesPage/>}/>
                <Route path="/categories/:categoryId" element={<CategoryDetailsPage/>}/>
                <Route path="/budgets" element={<BudgetsPage/>}/>
                <Route path="/budgets/:budgetId" element={<BudgetDetailsPage/>}/>
                <Route path="/insights" element={<InsightsPage/>}/>
                <Route path="/insights/:reportId" element={<TrendDetailsPage/>}/>
                <Route path="/insights/challenges/:challengeId?" element={<ChallengeDetailsPage/>}/>
                <Route path="/profile" element={<ProfilePage/>}/>
                <Route path="/settings" element={<SettingsPage/>}/>
                <Route path="/settings/account" element={<AccountPage/>}/>
                <Route path="/settings/connected-apps" element={<ConnectedAppsPage/>}/>
                <Route path="/settings/connected-apps/guide" element={<ConnectedAppsGuidePage/>}/>
                <Route path="/settings/categories" element={<SettingsCategoriesPage/>}/>
                <Route path="/settings/payment-type" element={<PaymentTypePage/>}/>
                <Route path="/settings/recurring-expenses" element={<RecurringExpensesPage/>}/>
                <Route path="/settings/display-currency" element={<DisplayCurrencyPage/>}/>
                <Route path="/settings/language" element={<LanguagePage/>}/>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/home"/>}/>
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </>
  );
}

export default AppRoutes;
