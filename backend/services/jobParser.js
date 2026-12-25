// Finds the company, role and status in emails about applications the user made.
// Plain rules, so nothing leaves this machine. Job adverts return null.

const STATUS_RULES = [
    ["rejected", /\bunfortunately\b|regret to inform|not (?:be )?(?:moving|proceeding|progressing)|(?:not|n't) (?:been )?(?:selected|shortlisted|successful)|other candidates|application was unsuccessful|no longer (?:being considered|under consideration)/i],
    ["offer", /pleased to offer you|(?:like|happy|delighted) to offer you (?:the|a|an) |(?:your|job|employment) offer (?:letter|from)|offer of employment/i],
    ["test", /your (?:\w+ )?assessment|assessment to complete|(?:invited|invitation|shortlisted) (?:to|for) (?:\w+ ){0,3}(?:test|assessment|challenge)|complete (?:the|your|this) (?:\w+ )?(?:test|assessment|challenge)/i],
    ["interview", /interview (?:is |has been )?(?:scheduled|confirmed|confirmation|invitation)|invit\w+ (?:you )?(?:to|for) (?:\w+ ){0,4}interview|schedule (?:your|an|a) (?:\w+ ){0,2}interview|your (?:\w+ )?interview (?:with|at|for|on)|you have been shortlisted|your (?:profile|application|resume) (?:has been|was|is) shortlisted/i],
    ["applied", /your application (?:was|has been) (?:successfully )?(?:sent|viewed|received|submitted)|(?<!(?:tailor|improve|boost|start|finish|complete) )your application (?:to|for|at|with) |(?:received|reviewing) your application|thank(?:s| you) for (?:applying|your application|(?:your|showing) interest in (?:the|our|joining))|successfully applied/i]
];

// Sites that send mail for other companies, so their name is not the employer.
const PLATFORMS = /(?:^|\.)(?:linkedin|naukri|internshala|indeed|glassdoor|unstop|wellfound|foundit|instahyre|cutshort|hirist|testgorilla|hackerrank|hackerrankforwork|hackerearth|codility|mettl|greenhouse|greenhouse-mail|lever|myworkday|myworkdayjobs|workday|smartrecruiters|ashbyhq|icims|zohorecruit|gmail|outlook|yahoo|hotmail)\./;

const NAME = "([A-Z0-9][^.,!?|:;()\\n]{1,60}?)";
const END = "(?=\\s+(?:has|was|is|and|as|for|on|we|to|with|position|role)\\b|\\.?\\s*$|[.,!?|:;()\\n])";
const ROLE = "([A-Z][^.!?|;\\n]{2,80}?)";

const BOTH = [ // role, then company
    new RegExp(`application (?:to|for) (?:the )?(?:position of |role of )?${ROLE}(?: position| role)? (?:at|with) ${NAME}${END}`),
    new RegExp(`(?:applying|interest in|offer you|interview)(?: to| for| in)?(?: the| a| an)? (?:position of |role of )?${ROLE}(?: position| role)? (?:at|with) ${NAME}${END}`)
];
const COMPANY = [
    new RegExp(`application (?:was|has been) (?:sent to|viewed by|received by|submitted to) ${NAME}${END}`),
    new RegExp(`(?:application|applying|interview|position|role|career|job) (?:at|to|with) ${NAME}${END}`),
    new RegExp(`assessment (?:to complete )?(?:for|from) ${NAME}${END}`),
    new RegExp(`offer (?:letter )?from ${NAME}${END}`)
];
const ROLES = [
    new RegExp(`(?:the|our|a|an) ${ROLE} (?:position|role|job|opening)\\b`),
    new RegExp(`(?:position|role) of ${ROLE}(?=\\s+(?:at|with|in)\\b|\\.?\\s*$|[.,!?|;])`),
    new RegExp(`applying for (?:the )?${ROLE}(?=\\s+(?:at|with|in)\\b|\\.?\\s*$|[.,!?|;])`)
];

const clean = (text) => String(text ?? "")
    .replace(/&#39;|&rsquo;|\u2019/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/[\u200b-\u200f\u034f\u00ad\s]+/g, " ").trim();

const companyKey = (name) => {
    const words = String(name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    return words.replace(/( (pvt|private|ltd|limited|inc|llc|llp|corp|corporation))+$/, "").replace(/ /g, "");
};

const firstMatch = (rules, texts) => {
    for (const text of texts) {
        for (const rule of rules) {
            const match = rule.exec(text);
            if (match) return match;
        }
    }
    return null;
};

function companyFromSender(from) {
    const domain = /@([\w.-]+)/.exec(from)?.[1].toLowerCase() ?? "";
    if (!domain || PLATFORMS.test(`${domain}.`)) return "";
    const parts = domain.split(".");
    const secondLevel = parts.length > 2 && /^(co|com|org|net|ac)$/.test(parts.at(-2));
    const label = parts.at(secondLevel ? -3 : -2) ?? "";
    // Prefer the sender's own spelling: "IBM Talent Acquisition" gives IBM.
    const own = from.replace(/\S*@\S*/g, "").match(/[\p{L}\p{N}]+/gu)?.find((w) => w.toLowerCase() === label);
    const name = own ?? label;
    return name.charAt(0).toUpperCase() + name.slice(1);
}

function parseJobEmail({ from, subject, snippet }) {
    const texts = [clean(subject), clean(snippet)];
    const status = STATUS_RULES.find(([, rule]) => texts.some((t) => rule.test(t)))?.[0];
    if (!status) return null;

    const both = firstMatch(BOTH, texts);
    const company = (both?.[2] ?? firstMatch(COMPANY, texts)?.[1] ?? companyFromSender(from ?? "")).trim();
    if (!companyKey(company)) return null;
    const role = (both?.[1] ?? firstMatch(ROLES, texts)?.[1] ?? "").trim();
    return { company, key: companyKey(company), role, status };
}

module.exports = { parseJobEmail, companyKey };
