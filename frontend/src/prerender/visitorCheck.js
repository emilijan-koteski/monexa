/** Hides the prepared page from visitors it was not made for, until the app shows them theirs. */
function hideFromOtherVisitors() {
  var isSignedIn = localStorage.getItem('refreshToken') !== null;
  var speaksAnotherLanguage =
    document.documentElement.lang === 'en' && (localStorage.getItem('language') || 'EN') !== 'EN';
  if (isSignedIn || speaksAnotherLanguage) {
    document.documentElement.classList.add('other-visitor');
  }
}

hideFromOtherVisitors();
