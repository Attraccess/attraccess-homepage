import { pathFor } from '../lib/routes';
import { GuideTable, GuideTemplate } from './GuideTable';

// Every legal statement was checked against the linked official text on 2026-12-13. Check it again before changing one.
const LINKS = {
  puwer9: 'https://www.legislation.gov.uk/uksi/1998/2306/regulation/9',
  hse: 'https://www.hse.gov.uk/work-equipment-machinery/training-competence.htm',
  osha178: 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.178',
};

const TEMPLATE = `Machine training record

Machine (name, ID, location):
Reason:  [ ] first use  [ ] refresher
         [ ] machine or task changed  [ ] after an incident

Covered
[ ] Hazards of this machine and the area around it
[ ] Guards, emergency stop, protective equipment
[ ] Set-up, starting, working, stopping, cleaning
[ ] What is not allowed (materials, operations)
[ ] What to do when it jams, fails or someone is hurt
[ ] Where the manual and instructions are kept
[ ] Operated the machine under supervision

Operator:
Date of training:
Trainer:
Assessed by, and date:
Limits (e.g. supervised only, no tool changes):
Refresher due:
Signatures:`;

export function GuideContentEn() {
  return (
    <>
      <h1>Machine training records: how to document operator training</h1>
      <p className="mt-5 text-lg">
        Who was trained on which machine, when, and by whom? You need that answer after an accident, in an audit, and every time someone new walks up to
        the lathe. This guide covers what to write down, when to refresh it, and where training records usually fall apart.
      </p>

      <h2>The short version</h2>
      <ul>
        <li>Train before first use, on the actual machine, and have the operator show you that they can do it.</li>
        <li>Record the operator, the machine, the date, the trainer and what was covered.</li>
        <li>Set a refresher date at the time of training. Retrain when the machine, the task or the behaviour changes.</li>
        <li>Keep the record where the decision is made: at the machine.</li>
      </ul>

      <h2>What to put in a machine training record</h2>
      <GuideTable
        head={['Entry', 'Why it matters']}
        rows={[
          ['Operator', 'One record per person, also when you train a group.'],
          ['Machine', 'Make, model and location. Being trained on one table saw says little about the next.'],
          ['Date of training', 'It shows that training came before first use, and it starts the clock for the refresher.'],
          ['Trainer', 'Someone can answer questions about it years later.'],
          ['What was covered', 'Hazards, guards, emergency stop, set-up, cleaning. “Induction done” proves very little.'],
          ['Assessment', 'Attending is not the same as being able to do it. Note who watched the operator work, and when.'],
          ['Limits', 'For example “supervised only” or “no tool changes”.'],
          ['Refresher due', 'Without a date, nobody will remember.'],
        ]}
      />

      <h2>A template you can copy</h2>
      <p>It fits on one page. Add the checks that are specific to your machine.</p>
      <GuideTemplate label="Machine training record template">{TEMPLATE}</GuideTemplate>

      <h2>What the rules say</h2>
      <p>The details depend on your country and your machines. Two examples show the range:</p>
      <h3>United Kingdom: PUWER</h3>
      <p>
        <a href={LINKS.puwer9}>Regulation 9 of the Provision and Use of Work Equipment Regulations 1998</a> requires employers to ensure that everyone who
        uses work equipment has received adequate training for health and safety, including how to use it, the risks and the precautions. The same goes for
        employees who supervise or manage its use. The regulation doesn’t set a form for the record, but a record is how you show that the training took
        place. The Health and Safety Executive explains what it expects on its page on <a href={LINKS.hse}>training and competence</a>.
      </p>
      <h3>United States: OSHA and powered industrial trucks</h3>
      <p>
        For forklifts and other powered industrial trucks, OSHA is specific. Under <a href={LINKS.osha178}>29 CFR 1910.178(l)</a>, the employer certifies
        that each operator has been trained and evaluated. The certification includes the operator’s name, the date of the training, the date of the
        evaluation and the identity of the person who carried them out. Each operator’s performance is evaluated at least once every three years. That
        list is a sensible minimum for other machines too.
      </p>
      <p>
        In Germany, an annual instruction with written dates and names is mandatory for work equipment. The{' '}
        <a href={pathFor('guide', 'de')} hrefLang="de">
          German version of this guide
        </a>{' '}
        covers those rules.
      </p>

      <h2>When to refresh training</h2>
      <p>
        Many workshops refresh once a year. Whatever interval you choose, some events shouldn’t wait for it. OSHA’s list for trucks works well for any
        machine: retrain when an operator has been seen working unsafely, was involved in an accident or near miss, failed an evaluation, moves to a
        different type of machine, or when conditions in the workplace change. We’d add one: when someone hasn’t used the machine for a long time.
      </p>

      <h2>Paper, spreadsheet or software</h2>
      <ul>
        <li>
          <strong>Paper</strong> is fine for a handful of people. It won’t remind you of a due date, and it’s rarely where the machine is.
        </li>
        <li>
          <strong>A spreadsheet</strong> can show due dates as long as one person looks after it. With several trainers you soon have two versions.
        </li>
        <li>
          <strong>Software</strong> pays off when people come and go, or when the record should count at the machine and not only in the office.
        </li>
      </ul>

      <h2>Where training records fall apart</h2>
      <ul>
        <li>There’s one sign-off sheet for the whole site and none per machine.</li>
        <li>Everyone signs on the same morning, and nobody went near the machine.</li>
        <li>New people start in March, but training happens every January.</li>
        <li>The list is correct, and nobody at the machine ever checks it.</li>
      </ul>

      <h2>From record to access</h2>
      <p>
        A record tells you who has been trained. It doesn’t stop anyone else from pressing start. Machine access control closes that gap: Attraccess keeps
        introductions per person and machine, can let them lapse after a set number of days, and checks them at an RFID reader before the machine is
        released. The training itself, and the responsibility for it, stay with you. See how it works in{' '}
        <a href={pathFor('industry', 'en')}>manufacturing</a>, <a href={pathFor('workshop', 'en')}>small and shared workshops</a>,{' '}
        <a href={pathFor('makerspace', 'en')}>makerspaces</a> and <a href={pathFor('research', 'en')}>university workshops and labs</a>.
      </p>

      <h2>Not legal advice</h2>
      <p>
        This guide is a summary and not legal advice. The linked texts in their current version, your own risk assessment and the rules in your country are
        what counts. If in doubt, ask your safety officer, your insurer or the authority responsible for you.
      </p>
    </>
  );
}
