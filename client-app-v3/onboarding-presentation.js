(function () {
  'use strict';

  const ONBOARDING_SLIDES = [
    ["Your coaching kickoff", "Health coaching for legal professionals", "We’ll agree your first week, then open the app together."],
    ["What are we working towards?", "Your goal", "[What you want to change and why it matters]", "First milestone", "[What we’ll measure and when we’ll review it]", "Your schedule", "[Work demands, travel and realistic time to train]"],
    ["Training that fits your week", "NORMAL WEEK", "Your training days", "Pick the days, session length", "and where you’ll train.", "BUSY WEEK", "Your backup plan", "Pick a shorter session or an option", "you can do at home.", "If work pushes a session out, use your backup or message me so we can adjust."],
    ["Your nutrition setup", "HOW YOU EAT", "WHAT YOU LOG", "Flexible guidance", "Visual portions and simple meal swaps.", "Structured meal plan", "Set meals, portions and prep.", "Weekly recap", "Tell me how often you followed the plan.", "Selected targets", "Track protein or another agreed habit.", "Exact macros", "Log calories, protein, carbs and fats.", "Choose one from each side. We’ll review how it fits after week one."],
    ["Your weekly check-in", "Everyone sends one short app update each week.", "WEEKLY RECAP", "Tell me what you got done, how food", "went and what got in the way.", "DAILY LOG + WEEKLY RECAP", "Log agreed habits or numbers as you go.", "We’ll look at them in your weekly review.", "We’ll agree the numbers worth tracking for your goal and how often to log them."],
    ["Your coaching schedule", "ZOOM  /  20–30 MINUTES", "After week one", "First check-in call", "Two weeks later", "Next Zoom", "Every two weeks", "Recurring Zoom", "On the first Zoom, we’ll review what worked, sort out any sticking points and adjust your plan.", "EVERY WEEK", "App check-in + a 5–10 minute Loom from me.", "That includes weeks when we’re on Zoom.", "BETWEEN CHECK-INS", "WhatsApp me when a question comes up", "or your schedule changes."],
    ["Your first week", "First workout", "[Day, time and location]", "Food action and tracking", "[One food action and what to log]", "App check-in", "[Due day, time and time zone]", "First Zoom", "[Date after week one, time and time zone]", "We’ll open your plan together in the app."],
    ["Let’s open your app", "We’ll walk through your actual plan together.", "Home", "Find your goal, next step and coach feedback.", "Training", "Open your first workout and see how to log a set.", "Nutrition", "Find your meals, portions or targets.", "Check-in", "Open the form you’ll submit each week.", "THE LEGAL EDGE APP SIGN-IN"],
    ["The Legal Edge referrals", "Know someone who’d benefit from coaching?", "If you’d be comfortable putting us in touch, I’d be happy to chat with them.", "2 extra months of coaching for you if they join as a paying client."]
  ];

  function openCoachOnboardingPresentation(client, trigger) {
    const coachId = state.user?.id;
    function canPresent() {
      return state.role === 'coach' && state.user?.id === coachId && state.client?.id === client.id
        && trigger.isConnected && !$('#coachApp').classList.contains('hidden');
    }
    if (!canPresent() || $('#coachOnboardingPresentation')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'coachOnboardingPresentation';
    dialog.className = 'onboarding-presentation';
    dialog.setAttribute('aria-labelledby', 'onboardingSlideTitle');
    dialog.innerHTML = `<header class="onboarding-presentation-bar">
      <strong>THE LEGAL EDGE</strong>
      <button class="btn ghost small" type="button" data-presentation-close>Close</button>
      </header><section class="onboarding-slide" aria-live="polite">
      <h2 id="onboardingSlideTitle" class="onboarding-slide-sr"></h2>
      <img width="1280" height="720" data-presentation-image alt="">
      </section><footer class="onboarding-presentation-bar">
      <button class="btn ghost small" type="button" data-presentation-back>Back</button>
      <span data-presentation-count></span>
      <div class="onboarding-presentation-actions">
      <button class="btn ghost small" type="button" data-presentation-client hidden>Open client view</button>
      <button class="btn primary small" type="button" data-presentation-next>Next</button>
      </div>
      </footer>`;
    const image = dialog.querySelector('[data-presentation-image]');
    const clientButton = dialog.querySelector('[data-presentation-client]');
    const back = dialog.querySelector('[data-presentation-back]');
    const next = dialog.querySelector('[data-presentation-next]');
    let index = 0;
    function renderSlide() {
      const slide = ONBOARDING_SLIDES[index];
      const isReferral = index === ONBOARDING_SLIDES.length - 1;
      const isWalkthrough = index === ONBOARDING_SLIDES.length - 2;
      dialog.querySelector('#onboardingSlideTitle').textContent = slide[0];
      image.alt = slide.join(' ');
      image.src = `./assets/onboarding/slide-${index + 1}.webp`;
      back.disabled = index === 0;
      clientButton.hidden = !isWalkthrough;
      next.textContent = isReferral ? 'Open client view' : isWalkthrough ? 'Referral slide' : 'Next';
      dialog.querySelector('[data-presentation-count]').textContent = `${index + 1} of ${ONBOARDING_SLIDES.length}`;
    }
    function openClientView() {
      const allowed = canPresent();
      dialog.close();
      if (allowed) $('#viewAsClient')?.click();
    }
    function advance() {
      if (!canPresent()) return dialog.close();
      if (index === ONBOARDING_SLIDES.length - 1) return openClientView();
      index++;
      renderSlide();
    }
    function previous() {
      if (index > 0) {
        index--;
        renderSlide();
      }
    }
    dialog.querySelector('[data-presentation-close]').onclick = () => dialog.close();
    back.onclick = previous;
    next.onclick = advance;
    clientButton.onclick = openClientView;
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        previous();
      }
      if (event.key === 'ArrowRight' && index < ONBOARDING_SLIDES.length - 1) {
        event.preventDefault();
        advance();
      }
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (canPresent()) trigger.focus();
    }, { once: true });
    renderSlide();
    document.body.append(dialog);
    dialog.showModal();
    next.focus();
  }

  const renderWorkspace = renderClientWorkspace;
  renderClientWorkspace = function () {
    const result = renderWorkspace();
    if (state.role !== 'coach' || !state.client) return result;
    const clientPreview = $('#coachMain')?.querySelector('#viewAsClient');
    if (!clientPreview || $('#presentOnboarding')) return result;
    const button = document.createElement('button');
    button.id = 'presentOnboarding';
    button.className = 'btn ghost small';
    button.type = 'button';
    button.textContent = 'Present onboarding';
    const client = state.client;
    button.onclick = () => openCoachOnboardingPresentation(client, button);
    clientPreview.before(button);
    return result;
  };

  const showScreen = show;
  show = function (selector) {
    const presentation = $('#coachOnboardingPresentation');
    if (selector !== '#coachApp' && presentation?.open) presentation.close();
    showScreen(selector);
  };
})();
