(() => {

  if (window.__indexCheckProExecuted) return;

  window.__indexCheckProExecuted = true;

  const pageText = (
    document.body?.innerText || ""
  ).toLowerCase();

  let status = "CHECK ERROR";
  let detail = "Google result layout was not recognized.";

  // Detect Google restrictions
  const blocked =
    /unusual traffic|captcha|our systems have detected|before you continue to google|automated queries/.test(pageText);

  if (blocked) {

    detail =
      "Google displayed a CAPTCHA, consent page, or automated-query restriction.";

  } else {

    // Check whether Google returned a result heading
    const resultHeading = document.querySelector(
      "#search a h3, #rso a h3"
    );

    // Check explicit no-results messages
    const noResults =
      /did not match any documents|no results found|your search - .* - did not match/.test(pageText);

    if (resultHeading) {

      status = "INDEXED";
      detail = "A Google Search result heading was found.";

    } else if (noResults) {

      status = "NOT INDEXED";
      detail = "Google explicitly displayed a no-results message.";

    }

  }

  chrome.runtime.sendMessage({
    type: "CHECK_RESULT",
    status,
    detail
  }).catch(() => {});

})();