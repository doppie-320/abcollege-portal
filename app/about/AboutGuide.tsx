import type { ReactNode } from "react";

export type OutlineItem = { id: string; title: string };
export type OutlineGroup = { id: string; title: string; items: readonly OutlineItem[] };

/** The About page outline, shown in the right-hand menu and used for the section ids. */
export const ABOUT_OUTLINE: readonly OutlineGroup[] = [
  { id: "explore", title: "Explore SOE Hub", items: [] },
  {
    id: "getting-started",
    title: "Getting Started",
    items: [
      { id: "account-setup-user", title: "Account setup (User)" },
      { id: "account-setup-admin", title: "Account setup (Admin)" },
      { id: "login", title: "Login" },
    ],
  },
  {
    id: "student-guide",
    title: "Student Guide",
    items: [
      { id: "home", title: "Home" },
      { id: "calendar", title: "Calendar" },
      { id: "attendance-pass", title: "Attendance pass" },
      { id: "student-profile", title: "Student profile" },
    ],
  },
  {
    id: "admin-guide",
    title: "Admin Guide",
    items: [
      { id: "admin-console", title: "Admin console" },
      { id: "user-account-review", title: "User account review" },
      { id: "manage-announcements", title: "Manage announcements" },
      { id: "manage-calendar-events", title: "Manage calendar events" },
      { id: "birthday-visibility", title: "Birthday visibility" },
      { id: "event-attendance", title: "Event attendance" },
      { id: "manage-fines", title: "Manage fines page" },
    ],
  },
  {
    id: "scanner-guide",
    title: "Scanner Guide",
    items: [
      { id: "before-you-start", title: "Before you start" },
      { id: "open-the-scanner", title: "Open the scanner" },
      { id: "scan-student-qr", title: "Scan a student QR" },
      { id: "verify-the-student", title: "Verify the student" },
      { id: "manual-lookup", title: "No QR? Use manual lookup" },
      { id: "session-log", title: "Session Log" },
    ],
  },
];

const LINK =
  "block rounded-[4px] py-1 text-[12.5px] leading-5 no-underline transition-colors duration-150 hover:text-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue";

/** Right-hand outline menu. Sticky on desktop, a compact boxed menu above the content on phones. */
export function AboutSidebar() {
  return (
    <aside className="aboutAside">
      <nav aria-label="About page outline" className="tick-frame bg-transparent p-4">
        <span className="tick-bl" aria-hidden="true" />
        <span className="tick-br" aria-hidden="true" />
        <p className="mono mb-3 border-b border-rule-soft pb-2 text-[10px] tracking-[0.12em] text-ink-soft uppercase">
          On this page
        </p>
        <ol className="m-0 list-none space-y-3.5">
          {ABOUT_OUTLINE.map((group, index) => (
            <li key={group.id}>
              <a
                href={`#${group.id}`}
                className={`${LINK} flex gap-2 font-semibold text-navy-deep`}
              >
                <span className="mono text-[10px] leading-5 text-orange">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {group.title}
              </a>
              {group.items.length > 0 && (
                <ul className="mt-1 mb-0 ml-[11px] list-none space-y-0.5 border-l border-rule-soft pl-3">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`} className={`${LINK} text-ink-soft`}>
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  );
}

export function AboutGuide() {
  return (
    <div className="aboutSections space-y-14">
      <Section id="explore" index={1} title="Explore SOE Hub">
        <p className="max-w-3xl text-[14px] leading-7 text-ink-soft">
          SOE Hub brings the student council’s everyday services into one website. Here is what each
          section does and how to use it.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {EXPLORE_CARDS.map((card, index) => (
            <article
              key={card.name}
              className="tick-frame row-span-6 grid grid-rows-subgrid gap-y-0 p-4"
            >
              <span className="tick-bl" aria-hidden="true" />
              <span className="tick-br" aria-hidden="true" />
              <span className="eyebrow page-eyebrow">
                SECTION / {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="font-display text-base font-semibold text-ink">{card.name}</h3>
              <p className="mt-2 text-[13px] leading-5 text-ink-soft">{card.description}</p>
              <hr className="hairline" />
              <h4 className="text-xs font-semibold text-ink">How to use it</h4>
              <p className="mt-1 text-[13px] leading-5 text-ink-soft">{card.usage}</p>
            </article>
          ))}
        </div>
        <p className="text-[13px] leading-6 text-ink-soft">
          SOE Hub works in a web browser on a computer, tablet, or phone. You can add it to your
          phone’s home screen, but you do not download it from an app store. The{" "}
          <strong className="text-ink">Suggestion Box</strong> tab is visible in the navigation but is
          marked “coming soon.”
        </p>
      </Section>

      <Section
        id="getting-started"
        index={2}
        title="Getting Started"
        lead="What you need before your first sign-in, how an account is approved, and how to log in or recover a password."
      >
        <Sub id="account-setup-user" title="Account setup (User)">
          <p>
            New student accounts are reviewed by a council admin. Signing up does{" "}
            <strong className="text-ink">not</strong> give you immediate access.
          </p>
          <Steps>
            <li>Open the SOE Hub link provided by the student council.</li>
            <li>
              On the login page, select <strong className="text-ink">Sign up</strong> under “Don’t
              have an account?”.
            </li>
            <li>
              Enter your <strong className="text-ink">First Name</strong>,{" "}
              <strong className="text-ink">Last Name</strong>, and a{" "}
              <strong className="text-ink">Email Address</strong> you can open. One email can have
              only one account.
            </li>
            <li>
              Select your <strong className="text-ink">Year Level</strong>, then optionally your{" "}
              <strong className="text-ink">Birthday</strong>. Tick the consent box if you want your
              birthday shown on the shared calendar; leave it unticked to keep it hidden.
            </li>
            <li>
              Enter your <strong className="text-ink">Student ID</strong> exactly as it appears on
              your school ID. Use letters and numbers only — no spaces or hyphens. A student ID can
              belong to only one account.
            </li>
            <li>
              Select your <strong className="text-ink">Program</strong>.
            </li>
            <li>
              Enter a <strong className="text-ink">Password</strong> with at least 8 characters, then
              re-enter it in <strong className="text-ink">Confirm Password</strong>.
            </li>
            <li>
              Select <strong className="text-ink">Request account</strong>. If a field is missing or
              incorrect, a short message appears under it — correct it and submit again.
            </li>
            <li>
              Confirm your email address if the portal sends a confirmation link. Open the link in the
              same browser where you signed up.
            </li>
            <li>
              Wait for approval. While you wait, the portal shows “You’re on the list” with the status{" "}
              <strong className="text-ink">Pending review</strong>. When an admin accepts your
              request, you receive the email “Your SOE Hub account was approved” with a login link.
            </li>
          </Steps>
          <p>
            You can also select <strong className="text-ink">Continue with Google</strong>. After
            choosing your Google account, the portal asks for the same student details in{" "}
            <strong className="text-ink">A few more details</strong>, then shows a summary before you
            select <strong className="text-ink">Request account</strong>.
          </p>
          <Callout label="Tip">
            Use the eye icon beside a password field to check what you typed before submitting. Add
            the council’s sender address to your contacts so approval and verification emails do not
            land in spam.
          </Callout>
          <Callout label="Important">
            Do not submit a second request with a different email to speed things up. Contact the
            student council so your existing request can be checked. If you were rejected, signing in
            shows “Your account request was rejected.”
          </Callout>
        </Sub>

        <Sub id="account-setup-admin" title="Account setup (Admin)">
          <p>
            Council officers do not use the student sign-up form. An admin account is created for an
            officer by the student council and its technical contact, and the account is added to the
            council’s admin list. There is no self-service way to become an admin.
          </p>
          <Steps>
            <li>
              Sign in with the email address and password registered for your council account.
            </li>
            <li>
              If two-step verification is turned on, enter the 6-digit code sent to your email.
            </li>
            <li>
              Open the account menu (your name or photo at the top right) and select{" "}
              <strong className="text-ink">My profile</strong>.
            </li>
            <li>
              Check your <strong className="text-ink">Full name</strong>,{" "}
              <strong className="text-ink">Role</strong>, and{" "}
              <strong className="text-ink">Email</strong>, and add a profile photo if you want one.
            </li>
            <li>
              The <strong className="text-ink">Admin console</strong> entry now appears in your
              account menu, with the extra admin tabs showing in the navigation.
            </li>
          </Steps>
          <Callout label="Important">
            If you cannot see <strong className="text-ink">Admin console</strong>, your account does
            not have admin access. Ask the council president or adviser to check your access — signing
            up again will not grant it.
          </Callout>
        </Sub>

        <Sub id="login" title="Login">
          <p>
            Open the SOE Hub login page, enter your{" "}
            <strong className="text-ink">Email Address</strong> and{" "}
            <strong className="text-ink">Password</strong>, and select{" "}
            <strong className="text-ink">Log in</strong>. If two-step verification is on, enter the
            6-digit code from your email. The portal then opens your{" "}
            <strong className="text-ink">Home</strong> page.
          </p>
          <p>
            <strong className="text-ink">Continue with Google</strong> signs you in with the Google
            account you used for SOE Hub. If that Google account has never requested access, an{" "}
            <strong className="text-ink">Account not found</strong> window appears; select{" "}
            <strong className="text-ink">Sign up</strong> to continue, or{" "}
            <strong className="text-ink">No</strong> to use a different email.
          </p>
          <p>
            <strong className="text-ink">Forgot password?</strong> on the login page sends a reset
            link to your email. Open the link in the same browser and on the same device within 60
            minutes, enter a new password, then sign in with it. A reset link works only once.
          </p>
          <Callout label="Messages you may see">
            “Still pending” means an admin has not approved you yet — wait for the approval email.
            “Rejected” means an admin declined the request — contact the student council if you
            believe it is a mistake. “This account does not exist” means the email has no account —
            select <strong className="text-ink">Sign up</strong> and submit a request.
          </Callout>
        </Sub>
      </Section>

      <Section
        id="student-guide"
        index={3}
        title="Student Guide"
        lead="For approved student members: announcements, the shared calendar, your attendance pass, and your student profile."
      >
        <Sub id="home" title="Home">
          <p>
            Home is the page you see after logging in. It is called{" "}
            <strong className="text-ink">SOE’s HAPPENING</strong> and works like a bulletin board.
            Announcement cards show a tag, title, a preview of the text, the author, and how long ago
            the post was made.
          </p>
          <Steps>
            <li>Select a card to open the full announcement, including photos, videos, or files.</li>
            <li>
              Type a word or phrase into <strong className="text-ink">Search announcements</strong>{" "}
              to narrow the list as you type.
            </li>
            <li>
              Open the tag menu beside the search box to filter by topic, or choose{" "}
              <strong className="text-ink">All</strong> to see everything again.
            </li>
            <li>
              Select the heart button to react; select it again to remove your reaction. Select the
              reaction count or the faces to see who reacted.
            </li>
            <li>
              Open a post, scroll to the comment area, type your comment, and select the send or
              comment button. Use a comment’s menu to edit or delete your own comment.
            </li>
          </Steps>
          <p>
            On a computer, the right side of Home shows a{" "}
            <strong className="text-ink">Birthdays</strong> card and an{" "}
            <strong className="text-ink">Up next</strong> countdown for the next calendar event. Those
            side cards are hidden on smaller screens — use the Calendar tab instead.
          </p>
          <Callout label="Tip">
            Selecting the tab for the page you are already on refreshes that page. This is useful on
            Home when you want to check for new announcements.
          </Callout>
        </Sub>

        <Sub id="calendar" title="Calendar">
          <p>
            The Calendar brings events, holidays, deadlines, and birthdays into one monthly view.
            Use the left and right arrows beside the month name to move a month at a time, or select{" "}
            <strong className="text-ink">Today</strong> to return to the current month.
          </p>
          <Steps>
            <li>Select a date in the month grid to see that day’s events and birthdays below.</li>
            <li>
              Each event shows its time, tag, and any details the council added, such as venue or what
              to bring.
            </li>
            <li>
              Check the month summary at the top for the number of events, holidays, and birthdays,
              and use the colour key below the toolbar.
            </li>
            <li>
              The <strong className="text-ink">Birthday celebrants</strong> panel lists members with
              birthdays in the selected month. Select a birthday to jump to that date.
            </li>
          </Steps>
          <p>
            Calendar tags are <strong className="text-ink">Event</strong> (general school or council
            activities), <strong className="text-ink">Academic</strong> (classes, exams, academic
            activities), <strong className="text-ink">Deadline</strong> (submission or payment
            dates), and <strong className="text-ink">Holiday</strong> (non-working days and school
            holidays).
          </p>
          <p>
            A birthday appears only if the member agreed to share it during sign-up and an admin has
            not hidden it. If your birthday is missing or you want it hidden, contact the student
            council — you cannot edit it from your profile.
          </p>
          <Callout label="Tip">Calendar times are in Philippine time.</Callout>
        </Sub>

        <Sub id="attendance-pass" title="Attendance pass">
          <p>
            Your Attendance page contains your personal pass and your attendance history. Open{" "}
            <strong className="text-ink">Attendance</strong> to see your photo or initials, name,
            student ID, and program/year.
          </p>
          <p>
            The large QR code is your <strong className="text-ink">static pass</strong> — your student
            ID in QR form. It does not change, so it can be printed and laminated. Show it clearly to
            the event officer, or select <strong className="text-ink">Full screen</strong> to make it
            larger. <strong className="text-ink">Save image</strong> saves the code as a picture you
            can print or keep on your phone.
          </p>
          <p>
            Some events do not accept the static pass. Open the{" "}
            <strong className="text-ink">Live code</strong> section instead: a QR code appears with a
            countdown and refreshes about every 30 seconds. Show it before the countdown ends and
            keep the page open while the officer scans it.
          </p>
          <p>
            The right side of the page (or below the pass on smaller screens) shows your history:{" "}
            <strong className="text-ink">Present</strong>,{" "}
            <strong className="text-ink">Rejected</strong>, your{" "}
            <strong className="text-ink">Last check-in</strong>, and a list of records with the event
            name, date, and status.
          </p>
          <Callout label="Important">
            Do not post, screenshot, or share your pass or live code. Sharing a pass can let someone
            else record attendance in your name and can be treated as misuse of attendance.
          </Callout>
          <p>
            An account without a student record does not receive a pass; it shows a{" "}
            <strong className="text-ink">Staff access</strong> card and the check-ins it can scan. If
            you are a student but see “No Events Assigned,” contact the student council so your
            student record can be checked.
          </p>
        </Sub>

        <Sub id="student-profile" title="Student profile">
          <p>
            Open your account menu and select{" "}
            <strong className="text-ink">Student profile</strong> to check your student ID, year
            level, program, and email. Select the copy button beside your student ID to copy it, or{" "}
            <strong className="text-ink">Attendance pass</strong> to jump to your pass.
          </p>
          <Steps>
            <li>
              Select the camera icon on your photo and choose{" "}
              <strong className="text-ink">Change photo</strong>.
            </li>
            <li>Pick an image from your device.</li>
            <li>Adjust the crop so your face is clear, then confirm and save.</li>
            <li>Wait for “Saving…” to finish.</li>
          </Steps>
          <p>
            Use a recent, clear photo — officers compare it with the person presenting the pass at
            events. <strong className="text-ink">View profile picture</strong> shows the whole photo,
            and <strong className="text-ink">Remove photo</strong> returns you to your initials.
          </p>
          <p>
            The <strong className="text-ink">GWA calculator</strong> is a scratchpad for estimating
            your General Weighted Average; it is not saved to your account. Enter a subject code,
            units (greater than 0, up to 12 per subject), and a grade point from 1.00 to 5.00. Select{" "}
            <strong className="text-ink">Add subject</strong> for another row; rows missing a subject,
            units, or grade are skipped. Select <strong className="text-ink">Clear all</strong> to
            start over.
          </p>
          <p className="mono text-[12px] text-ink">
            GWA = Σ(grade point × units) ÷ total units
          </p>
        </Sub>
      </Section>

      <Section
        id="admin-guide"
        index={4}
        title="Admin Guide"
        lead="For council admins. Admin tools are reached from the Admin console in your account menu."
      >
        <Sub id="admin-console" title="Admin console">
          <p>
            Open your account menu at the top right and select{" "}
            <strong className="text-ink">Admin console</strong>. The console has two modules:
          </p>
          <Bullets>
            <li>
              <strong className="text-ink">User Account Review</strong> — approve or reject student
              registrations.
            </li>
            <li>
              <strong className="text-ink">Event Attendance</strong> — manage check-in for events and
              export attendance.
            </li>
          </Bullets>
          <p>
            If you do not see <strong className="text-ink">Admin console</strong>, your account is
            not an admin account.
          </p>
        </Sub>

        <Sub id="user-account-review" title="User account review">
          <Steps>
            <li>
              Open <strong className="text-ink">Admin console → User Account Review</strong>. The
              page opens on the <strong className="text-ink">Pending</strong> filter.
            </li>
            <li>
              Search by name, student ID, email, or program, or switch between{" "}
              <strong className="text-ink">All</strong>, <strong className="text-ink">Pending</strong>,{" "}
              <strong className="text-ink">Accepted</strong>, and{" "}
              <strong className="text-ink">Rejected</strong>.
            </li>
            <li>Select an applicant in the left-hand list.</li>
            <li>
              Check the details on the right: name, photo, email, student ID, program, year level,
              birthday, and date submitted.
            </li>
            <li>
              Select <strong className="text-ink">Accept application</strong> or{" "}
              <strong className="text-ink">Reject</strong>.
            </li>
          </Steps>
          <p>
            Accepting changes the status to <strong className="text-ink">Accepted</strong> and emails
            the applicant “Your SOE Hub account was approved” with a login link. If the email cannot
            be sent, the decision is still saved — tell the applicant directly.
          </p>
          <p>
            <strong className="text-ink">Reject</strong> offers two choices:{" "}
            <strong className="text-ink">Reject</strong>, which deletes the account automatically
            after 7 days, and <strong className="text-ink">Reject immediately</strong>, which deletes
            it now with no grace period and cannot be undone. The applicant receives a rejection
            email.
          </p>
          <p>
            The top of the page shows counts for each status and a{" "}
            <strong className="text-ink">Review progress</strong> bar. The list shows 10 applicants at
            a time; use the page controls to move through it.
          </p>
          <Callout label="Tip">
            Check the applicant’s student ID carefully. Two accounts cannot share a student ID, so a
            duplicate often means the student already signed up with another email.
          </Callout>
        </Sub>

        <Sub id="manage-announcements" title="Manage announcements">
          <p>
            Admins can create, edit, and delete announcements on Home. Students can only read, react,
            and comment.
          </p>
          <Steps>
            <li>
              Select <strong className="text-ink">Home</strong>, then{" "}
              <strong className="text-ink">Create post</strong> in the toolbar above the feed.
            </li>
            <li>Enter a title.</li>
            <li>
              Choose a tag: <strong className="text-ink">General</strong>,{" "}
              <strong className="text-ink">Academic</strong>,{" "}
              <strong className="text-ink">Event</strong>,{" "}
              <strong className="text-ink">Finance</strong>, or{" "}
              <strong className="text-ink">Transparency</strong>.
            </li>
            <li>
              Write the announcement in the editor. The toolbar adds headings, bold, italic,
              underline, strikethrough, highlight, inline code, lists, quotes, code blocks, dividers,
              alignment, links, images, videos, and file attachments.
            </li>
            <li>
              To add media, use the <strong className="text-ink">Insert</strong> menu and paste a web
              address or upload a file from your device.
            </li>
            <li>
              Select <strong className="text-ink">Preview</strong> to see the post as it will appear
              on the bulletin board, then <strong className="text-ink">Publish</strong>.
            </li>
          </Steps>
          <p>
            To change a post, open its menu (three dots) on Home and select{" "}
            <strong className="text-ink">Edit</strong> or{" "}
            <strong className="text-ink">Delete</strong>. Deleting a post also removes its reactions
            and comments and cannot be undone. Admins can delete any comment but can edit only their
            own.
          </p>
          <Callout label="Tip">
            Use <strong className="text-ink">Preview</strong> before publishing a long post with
            media, especially when photos are grouped in a gallery.
          </Callout>
        </Sub>

        <Sub id="manage-calendar-events" title="Manage calendar events">
          <p>Admins can add, edit, and delete events. Students see the calendar but cannot change it.</p>
          <Steps>
            <li>
              Select <strong className="text-ink">Calendar</strong>, then{" "}
              <strong className="text-ink">Add event</strong>, or double-click a day in the month
              grid.
            </li>
            <li>Enter the event title.</li>
            <li>
              Choose a tag: <strong className="text-ink">Event</strong>,{" "}
              <strong className="text-ink">Academic</strong>,{" "}
              <strong className="text-ink">Deadline</strong>, or{" "}
              <strong className="text-ink">Holiday</strong>.
            </li>
            <li>
              Turn on <strong className="text-ink">All-day</strong> if the event lasts the whole day.
              Choosing <strong className="text-ink">Holiday</strong> turns it on automatically.
            </li>
            <li>
              Choose the <strong className="text-ink">Starts</strong> and{" "}
              <strong className="text-ink">Ends</strong> date and time.
            </li>
            <li>
              Optionally add <strong className="text-ink">Details</strong> such as venue, dress code,
              or what to bring.
            </li>
            <li>
              Select <strong className="text-ink">Add event</strong>. The event appears on the
              calendar immediately.
            </li>
          </Steps>
          <p>
            To edit or delete an event, select its date on the calendar, then{" "}
            <strong className="text-ink">Edit</strong> or{" "}
            <strong className="text-ink">Delete</strong> beside it in the day panel.
          </p>
          <Callout label="Important">
            Deleting an event removes it from everyone’s calendar. If it has attendance records, the
            confirmation tells you how many, and deleting the event also deletes those records. Export
            the CSV first if you need a copy — this cannot be undone.
          </Callout>
        </Sub>

        <Sub id="birthday-visibility" title="Birthday visibility">
          <Steps>
            <li>
              Select <strong className="text-ink">Calendar</strong>.
            </li>
            <li>
              Find the <strong className="text-ink">Birthday celebrants</strong> panel.
            </li>
            <li>Select the eye icon beside a member to hide or show that birthday.</li>
            <li>
              Use <strong className="text-ink">Show all</strong> or{" "}
              <strong className="text-ink">Hide all</strong> to change every birthday in the selected
              month.
            </li>
          </Steps>
          <p>
            Hiding a birthday removes it from the calendar and the Home birthday card for members.
            The member’s birthday remains saved in their record, and the panel shows how many
            birthdays are hidden.
          </p>
        </Sub>

        <Sub id="event-attendance" title="Event attendance">
          <p>
            The Event Attendance module is where you turn check-in on, assign scanners, review the
            roster, correct records, and export results.
          </p>
          <p>
            Open <strong className="text-ink">Admin console → Event Attendance</strong>. Every
            calendar event is listed with one of these statuses:
          </p>
          <Bullets>
            <li>
              <strong className="text-ink">Open now</strong> — check-in is taking attendance and the
              window is open.
            </li>
            <li>
              <strong className="text-ink">Upcoming</strong> — attendance is on, but the window has
              not opened yet.
            </li>
            <li>
              <strong className="text-ink">Closed</strong> — the check-in window has passed.
            </li>
            <li>
              <strong className="text-ink">Not tracked</strong> — attendance is turned off for this
              event.
            </li>
          </Bullets>
          <p>
            Select an event to open its attendance page. In{" "}
            <strong className="text-ink">Check-in settings</strong>, turn on{" "}
            <strong className="text-ink">Takes attendance</strong>, decide whether to{" "}
            <strong className="text-ink">Accept static passes</strong>, and set{" "}
            <strong className="text-ink">Check-in opens</strong> and{" "}
            <strong className="text-ink">Check-in closes</strong>. Blank times use the defaults: 30
            minutes before the event starts and when the event ends. Check the{" "}
            <strong className="text-ink">Current window</strong> preview, then select{" "}
            <strong className="text-ink">Save settings</strong>. The closing time must be after the
            opening time.
          </p>
          <p>
            To let other council members help, find the{" "}
            <strong className="text-ink">Scanners</strong> panel, enter their account email in{" "}
            <strong className="text-ink">Assign by email</strong>, and select{" "}
            <strong className="text-ink">Assign</strong>. Admins can scan every event. Remove a
            scanner with the remove icon beside their name.
          </p>
          <p>
            The <strong className="text-ink">Attendance roster</strong> shows everyone recorded for
            the event. Search by name, student ID, course, note, or recorder; filter by{" "}
            <strong className="text-ink">All</strong>,{" "}
            <strong className="text-ink">Present</strong>, or{" "}
            <strong className="text-ink">Rejected</strong>; and sort by student name, status, or time
            recorded. Each row shows the student, course/year, status, time recorded, method,
            recorder, and note. Method is <strong className="text-ink">Scan</strong> for a live code,{" "}
            <strong className="text-ink">Static</strong> for a static pass, and{" "}
            <strong className="text-ink">Manual</strong> for a typed student ID. Select the history
            icon to see recorded and changed entries for a student.
          </p>
          <p>
            In <strong className="text-ink">Record manually</strong>, enter a student ID, choose{" "}
            <strong className="text-ink">Present</strong> or{" "}
            <strong className="text-ink">Rejected</strong>, optionally add a note, and select{" "}
            <strong className="text-ink">Save record</strong>. A manual record overrides the
            student’s existing record for the event. To remove a record, select the remove icon on
            the student’s row and confirm — the removal is permanent.
          </p>
          <p>
            Select <strong className="text-ink">Export CSV</strong> at the top of the page or beside
            the roster heading to download the current roster, sorted by last name. The columns are{" "}
            <span className="mono text-[12px] text-ink">
              student_id, last_name, first_name, course, year_level, status, method, recorded_at,
              recorded_by, note
            </span>
            . The export does not include the full change history.
          </p>
          <Callout label="Note">
            The roster page does not update live. Reload the page to see the latest records saved by
            other scanners.
          </Callout>
        </Sub>

        <Sub id="manage-fines" title="Manage fines page">
          <p>
            The <strong className="text-ink">Manage Fines</strong> page keeps the council’s record of
            student fines and their payment status. Only council admins can open it.
          </p>
          <Steps>
            <li>
              Open <strong className="text-ink">Admin console → Manage Fines</strong>.
            </li>
            <li>
              Use the search box to find a student by name or student ID, and filter the list by
              status.
            </li>
            <li>
              Select a student to see their fines, or add a new fine with the amount, reason, and due
              date.
            </li>
            <li>
              Save the record. The student’s outstanding balance updates with the new fine.
            </li>
            <li>
              When a fine is paid, open its record, mark it as settled, and add a note if you need to
              record how it was paid.
            </li>
          </Steps>
          <p>
            Keep the reason and amount specific so the record can be explained to the student later.
            Correct a wrong entry as soon as you notice it; do not delete a record just to hide an
            unpaid fine.
          </p>
          <Callout label="Important">
            Fines are official council records. Check the student’s name and student ID before saving,
            and never mark a fine as settled before payment is confirmed.
          </Callout>
        </Sub>
      </Section>

      <Section
        id="scanner-guide"
        index={5}
        title="Scanner Guide"
        lead="For student members assigned to scan attendance, and admins who scan at events. You do not need admin access to scan — an admin must assign you to the event first."
      >
        <Sub id="before-you-start" title="Before you start">
          <p>Check the following before you open the scanner:</p>
          <Bullets>
            <li>Your account is approved and you can sign in.</li>
            <li>An admin has assigned you as a scanner for the event.</li>
            <li>
              The event is taking attendance and its check-in window is open or about to open.
            </li>
            <li>Your phone or tablet has a working camera and an internet connection.</li>
            <li>You have allowed the browser to use the camera.</li>
          </Bullets>
          <p>
            If you are not assigned, the Scanner page says: “You aren’t assigned to scan for any
            upcoming or ongoing events. Ask a council admin to add you as a scanner.”
          </p>
        </Sub>

        <Sub id="open-the-scanner" title="Open the scanner">
          <Steps>
            <li>
              Select <strong className="text-ink">Attendance</strong>.
            </li>
            <li>
              On the staff card, select <strong className="text-ink">Start scanning</strong>. If you
              are also a student, you may see <strong className="text-ink">Scan students</strong> in
              the page header instead.
            </li>
            <li>
              At the top of the <strong className="text-ink">Scan Attendance</strong> page, open the{" "}
              <strong className="text-ink">Scanning for</strong> menu and choose the correct event.
            </li>
            <li>Check the event status and check-in window shown below the menu.</li>
            <li>
              Select <strong className="text-ink">Start camera</strong>. When the browser asks for
              camera permission, select <strong className="text-ink">Allow</strong>.
            </li>
          </Steps>
          <Callout label="Important">
            Use the correct event in the <strong className="text-ink">Scanning for</strong> menu. A
            scan saved to the wrong event is hard to fix later.
          </Callout>
        </Sub>

        <Sub id="scan-student-qr" title="Scan a student QR">
          <Steps>
            <li>Hold the student’s QR code inside the camera frame.</li>
            <li>
              The camera reads the code automatically; you do not need to press a shutter button. On
              many phones, a short vibration confirms that a code was read.
            </li>
            <li>
              A verification window opens with the student’s photo, name, student ID, course, and
              year level.
            </li>
          </Steps>
          <p>
            If the code cannot be read, ask the student to increase screen brightness, clean the
            screen, or open the live code. You can also type their student number instead (see{" "}
            <a href="#manual-lookup" className="text-blue hover:underline">
              No QR? Use manual lookup
            </a>
            ).
          </p>
        </Sub>

        <Sub id="verify-the-student" title="Verify the student">
          <Steps>
            <li>Look at the photo on file and compare it with the person in front of you.</li>
            <li>
              Check the student ID and course/year against the student’s school ID if you are unsure.
            </li>
            <li>
              Check the status shown: <strong className="text-ink">Not recorded</strong> means no
              decision yet, <strong className="text-ink">Present</strong> means already checked in,
              and <strong className="text-ink">Rejected</strong> means already marked as not present.
            </li>
            <li>
              Select <strong className="text-ink">Accept</strong> to check the student in, or{" "}
              <strong className="text-ink">Reject</strong> and confirm in the next window.
            </li>
            <li>The next student can be scanned immediately; the camera stays on.</li>
          </Steps>
          <p>
            On a computer with a keyboard, press{" "}
            <strong className="text-ink">A</strong> to accept,{" "}
            <strong className="text-ink">R</strong> to reject, and{" "}
            <strong className="text-ink">Esc</strong> to cancel and close the verification window.
          </p>
          <p>
            If the student is already recorded, the window warns you. Accepting again keeps the
            present record; accepting a rejected student checks them in. Changing a recorded status
            asks you to confirm first — only do this when the person and the ID clearly match.
          </p>
          <p>
            A <strong className="text-ink">static pass</strong> is the student’s ID in QR form and can
            be copied, so always check the face carefully. A{" "}
            <strong className="text-ink">live code</strong> changes every few seconds and is harder to
            copy. The verification window labels a static pass with{" "}
            <strong className="text-ink">STATIC PASS</strong> so you know to check carefully.
          </p>
        </Sub>

        <Sub id="manual-lookup" title="No QR? Use manual lookup">
          <p>
            Use this when a student’s phone is dead, the screen is cracked, or they cannot show a
            pass.
          </p>
          <Steps>
            <li>
              In the <strong className="text-ink">No pass? Enter their student number</strong> box,
              type the student’s ID.
            </li>
            <li>
              Select <strong className="text-ink">Find</strong>. The verification window opens with
              the student’s details.
            </li>
            <li>
              Optionally, type a <strong className="text-ink">Reason</strong>, for example “Phone
              died.”
            </li>
            <li>
              Select <strong className="text-ink">Accept</strong> or{" "}
              <strong className="text-ink">Reject</strong>. The record is saved as a manual check-in
              under your name.
            </li>
          </Steps>
          <Callout label="Important">
            Only use manual lookup after checking the student’s school ID. The reason is optional but
            helps the council understand the record later.
          </Callout>
        </Sub>

        <Sub id="session-log" title="Session Log">
          <p>
            The <strong className="text-ink">This session</strong> panel lists the students you have
            accepted or rejected on this device. It shows the student’s name, ID, time, and status,
            and keeps up to 50 entries.
          </p>
          <p>
            It is <strong className="text-ink">not</strong> the official attendance record and is not
            saved permanently. The official record is the event’s attendance roster, which admins can
            view and export.
          </p>
          <p>
            If a save fails, the entry is removed from the session log and a message explains what
            happened. Ask the student to show the pass again, or use manual lookup, and try once more.
          </p>
          <Callout label="Good practice">
            Test the camera and one demo scan before the queue starts. Keep the device charged and
            connected. Do not share your login or lend your device while signed in. At the end of
            your shift, log out.
          </Callout>
        </Sub>
      </Section>
    </div>
  );
}

const EXPLORE_CARDS = [
  {
    name: "Home",
    description:
      "A central place for announcements and a quick look at upcoming events and birthdays.",
    usage:
      "Select Home in the navigation bar to check the latest information and see what is coming up.",
  },
  {
    name: "Calendar",
    description: "The calendar brings together school events and birthdays in a monthly view.",
    usage:
      "Select Calendar, browse to a month, and choose a date to see its events and celebrants.",
  },
  {
    name: "Attendance",
    description:
      "The attendance section provides your student pass and attendance history for events.",
    usage:
      "Select Attendance to view your pass and present its QR code to authorized event staff for check-in. You can also review your attendance history there.",
  },
  {
    name: "Suggestion Box",
    description: "A planned space for sharing suggestions with the student council.",
    usage:
      "This feature is not available yet. Check the navigation bar for updates when it becomes available.",
  },
  {
    name: "User Account Review",
    description: "An admin-only area for reviewing student account requests.",
    usage:
      "Admins can select User Account Review in the navigation bar to inspect requests and accept or reject them.",
  },
] as const;

function Section({
  id,
  index,
  title,
  lead,
  children,
}: {
  id: string;
  index: number;
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="aboutAnchor">
      <div className="flex items-baseline gap-3 border-b border-rule pb-2.5">
        <span className="mono text-[12px] leading-none text-orange">
          {String(index).padStart(2, "0")}
        </span>
        <h2 className="font-display text-[length:var(--fs-section)] leading-none font-semibold text-ink uppercase">
          {title}
        </h2>
      </div>
      {lead && <p className="mt-3.5 max-w-3xl text-[14px] leading-7 text-ink-soft">{lead}</p>}
      <div className="mt-6 space-y-7">{children}</div>
    </section>
  );
}

function Sub({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="aboutAnchor">
      <h3 className="font-display text-[17px] leading-snug font-semibold text-ink">{title}</h3>
      <div className="mt-2 space-y-2.5 text-[14px] leading-7 text-ink-soft">{children}</div>
    </section>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return (
    <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-[14px] leading-7 text-ink-soft marker:font-mono marker:text-[12px] marker:text-orange">
      {children}
    </ol>
  );
}

function Bullets({ children }: { children: ReactNode }) {
  return (
    <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[14px] leading-7 text-ink-soft marker:text-orange">
      {children}
    </ul>
  );
}

function Callout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-3.5 border-l-2 border-orange bg-vellum/40 px-3.5 py-2.5">
      <p className="mono text-[10px] tracking-[0.12em] text-orange uppercase">{label}</p>
      <p className="mt-1 text-[13px] leading-6 text-ink-soft">{children}</p>
    </div>
  );
}
