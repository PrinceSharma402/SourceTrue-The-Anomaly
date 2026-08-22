/* =========================================================
   SOURCETRUE
   APPLICATION LOGIC
========================================================= */

const content = document.querySelector(".content");
const navItems = document.querySelectorAll(".nav-item");


// Save the original dashboard
const dashboardHTML = content.innerHTML;


/* =========================================================
   NAVIGATION
========================================================= */

navItems.forEach((item) => {

    item.addEventListener("click", (event) => {

        event.preventDefault();

        const pageName =
            item.querySelector("span:last-child").textContent.trim();

        navItems.forEach((nav) => {
            nav.classList.remove("active");
        });

        item.classList.add("active");

        navigateTo(pageName);

    });

});


function navigateTo(pageName) {

    switch (pageName) {

        case "Dashboard":
            content.innerHTML = dashboardHTML;
            break;

        case "Enrich Product":
            renderEnrichProduct();
            break;

        case "Batch Processing":
            renderBatchProcessing();
            break;

        case "Products":
            renderProducts();
            break;

        case "Review Queue":
            renderReviewQueue();
            break;

        case "Evidence":
            renderEvidence();
            break;

        case "Trust Audit":
            renderTrustAudit();
            break;

        case "Analytics":
            renderAnalytics();
            break;

        case "Settings":
            renderSettings();
            break;

        default:
            content.innerHTML = `
                <div class="empty-state">
                    <h1>Page not found</h1>
                </div>
            `;
    }

}


/* =========================================================
   PAGE HEADER HELPER
========================================================= */

function pageHeader(eyebrow, title, description) {

    return `
        <section class="page-header">

            <div>

                <p class="eyebrow">
                    ${eyebrow}
                </p>

                <h1>
                    ${title}
                </h1>

                <p class="page-description">
                    ${description}
                </p>

            </div>

        </section>
    `;

}


/* =========================================================
   ENRICH PRODUCT
========================================================= */

function renderEnrichProduct() {

    content.innerHTML = `

        ${pageHeader(
            "EVIDENCE-FIRST ENRICHMENT",
            "Enrich Product",
            "Turn one raw product record into trusted, traceable product intelligence."
        )}

        <section class="enrich-layout">

            <div class="panel enrich-input-panel">

                <div class="panel-header">

                    <div>
                        <h2>Product input</h2>

                        <p>
                            Enter an MPN or product description to begin.
                        </p>
                    </div>

                </div>


                <div class="form-body">

                    <label>
                        Manufacturer Part Number
                    </label>

                    <input
                        id="mpnInput"
                        class="form-input"
                        placeholder="e.g. DCB518ASTS06G"
                    >


                    <label>
                        Product Description
                    </label>

                    <textarea
                        id="descriptionInput"
                        class="form-input textarea"
                        placeholder="e.g. Diablo 1/2&quot; x 18&quot; Sanding Belt 6pc"
                    ></textarea>


                    <button
                        class="primary-button enrich-start"
                        onclick="startEnrichment()"
                    >
                        ✦ Start Enrichment
                    </button>

                </div>

            </div>


            <div class="panel pipeline-panel">

                <div class="panel-header">

                    <div>
                        <h2>Trust pipeline</h2>

                        <p>
                            Every stage leaves a trace.
                        </p>
                    </div>

                </div>


                <div class="pipeline">

                    <div class="pipeline-step">
                        <span>1</span>
                        <div>
                            <strong>Identify</strong>
                            <small>Resolve the product identity</small>
                        </div>
                    </div>


                    <div class="pipeline-line"></div>


                    <div class="pipeline-step">
                        <span>2</span>
                        <div>
                            <strong>Classify</strong>
                            <small>Determine product taxonomy</small>
                        </div>
                    </div>


                    <div class="pipeline-line"></div>


                    <div class="pipeline-step">
                        <span>3</span>
                        <div>
                            <strong>Extract</strong>
                            <small>Collect candidate attributes</small>
                        </div>
                    </div>


                    <div class="pipeline-line"></div>


                    <div class="pipeline-step">
                        <span>4</span>
                        <div>
                            <strong>Validate</strong>
                            <small>Check sources and values</small>
                        </div>
                    </div>


                    <div class="pipeline-line"></div>


                    <div class="pipeline-step">
                        <span>5</span>
                        <div>
                            <strong>Trust decision</strong>
                            <small>Verify, conflict or withhold</small>
                        </div>
                    </div>

                </div>

            </div>

        </section>


        <section id="enrichmentResult"></section>

    `;
}


/* =========================================================
   ENRICHMENT DEMO
========================================================= */

function startEnrichment() {

    const mpn =
        document.getElementById("mpnInput").value.trim()
        || "DCB518ASTS06G";

    const description =
        document.getElementById("descriptionInput").value.trim()
        || 'Diablo 1/2" x 18" Sanding Belt 6pc';


    const result =
        document.getElementById("enrichmentResult");


    result.innerHTML = `

        <div class="processing-card">

            <div class="spinner"></div>

            <div>

                <strong>Enriching ${mpn}...</strong>

                <p>
                    Checking manufacturer sources, extracting attributes
                    and building the evidence trail.
                </p>

            </div>

        </div>

    `;


    setTimeout(() => {

        result.innerHTML = `

            <div class="panel result-panel">

                <div class="result-header">

                    <div>

                        <p class="eyebrow">
                            ENRICHMENT COMPLETE
                        </p>

                        <h2>${description}</h2>

                        <p class="muted">
                            MPN: ${mpn}
                        </p>

                    </div>

                    <span class="badge verified">
                        ✓ VERIFIED
                    </span>

                </div>


                <div class="result-grid">

                    <div class="result-attribute">

                        <span>Manufacturer</span>

                        <strong>Freud America, Inc.</strong>

                        <small>
                            Manufacturer website · 95% authority
                        </small>

                    </div>


                    <div class="result-attribute">

                        <span>Brand</span>

                        <strong>Diablo</strong>

                        <small>
                            Manufacturer source · 95% authority
                        </small>

                    </div>


                    <div class="result-attribute">

                        <span>MPN</span>

                        <strong>${mpn}</strong>

                        <small>
                            Direct input + manufacturer evidence
                        </small>

                    </div>


                    <div class="result-attribute conflicted-box">

                        <span>Grit</span>

                        <strong>WITHHELD</strong>

                        <small>
                            Sources disagree: 80 vs 60
                        </small>

                        <span class="badge conflicted">
                            ! CONFLICTED
                        </span>

                    </div>

                </div>


                <div class="evidence-strip">

                    <strong>Evidence coverage</strong>

                    <span>94%</span>

                    <div class="progress">

                        <div style="width:94%"></div>

                    </div>

                </div>

            </div>

        `;

    }, 1200);

}


/* =========================================================
   BATCH PROCESSING
========================================================= */

function renderBatchProcessing() {

    content.innerHTML = `

        ${pageHeader(
            "BATCH WORKSPACE",
            "Batch Processing",
            "Process product records while preserving trust, evidence and human review."
        )}

        <section class="panel upload-panel">

            <div class="upload-zone">

                <div class="upload-icon">↑</div>

                <h2>Upload product dataset</h2>

                <p>
                    Upload your CSV or Excel dataset to begin processing.
                </p>

                <button class="secondary-button" onclick="openDatasetPicker()">
                    Choose Dataset
                </button>

                <small>Supported: .xlsx · .xls · .csv</small>

            </div>

        </section>

        <section id="batchRunArea"></section>

        <section class="stats-grid batch-stats">

            <div class="stat-card">
                <p>ROWS RECEIVED</p>
                <h3 id="batchRows">17</h3>
                <span id="batchRowsText">Current demo dataset</span>
            </div>

            <div class="stat-card">
                <p>PROCESSED</p>
                <h3 class="green-text" id="batchProcessed">17</h3>
                <span>Current batch</span>
            </div>

            <div class="stat-card">
                <p>VERIFIED</p>
                <h3 class="green-text">26</h3>
                <span>Trusted attribute values</span>
            </div>

            <div class="stat-card">
                <p>NEEDS REVIEW</p>
                <h3 class="orange-text">1</h3>
                <span>Conflicting evidence</span>
            </div>

        </section>

        <section class="panel">

            <div class="panel-header">
                <div>
                    <h2>Processing history</h2>
                    <p>Recent dataset runs</p>
                </div>
            </div>

            <div class="batch-row">

                <div>
                    <strong id="lastDatasetName">Sample Dataset - Input.xlsx</strong>
                    <small id="lastDatasetMeta">17 products · Demo run</small>
                </div>

                <span class="badge verified" id="batchStatus">
                    ✓ COMPLETED
                </span>

                <span id="batchProgressText">17 / 17</span>

            </div>

        </section>
    `;
}


/* =========================================================
   PRODUCTS
========================================================= */

function renderProducts() {

    content.innerHTML = `

        ${pageHeader(
            "PRODUCT CATALOGUE",
            "Products",
            "Browse enriched products and inspect their trust state."
        )}

        <div class="toolbar">

            <input
                class="form-input"
                id="productSearch"
                placeholder="Search products or MPN..."
            >

            <select class="form-input" id="trustFilter">
                <option>All trust states</option>
                <option>Verified</option>
                <option>Conflicted</option>
                <option>Unsupported</option>
            </select>

        </div>

        <section class="panel product-table">

            <div class="table-header">
                <span>PRODUCT</span>
                <span>MPN</span>
                <span>MANUFACTURER</span>
                <span>TRUST STATE</span>
            </div>

            <div class="product-row product-clickable"
                 onclick="showProductDetail('DCB518ASTS06G')">
                <div>
                    <strong>DCB518ASTS06G Diablo</strong>
                    <small>1/2"x18" Sanding Belt 6pc</small>
                </div>
                <span>DCB518ASTS06G</span>
                <span>Freud America, Inc.</span>
                <span class="badge conflicted">! CONFLICTED</span>
            </div>

            ${productRow(
                "3M 775L Stikit Film P120",
                "Cubitron II 50 Disc/Box",
                "3MABR-7100045865",
                "3M",
                "verified"
            )}

            ${productRow(
                "3M 775L Stikit Film P80",
                "Cubitron II 50 Disc/Box",
                "3MABR-7100048736",
                "3M",
                "verified"
            )}

            ${productRow(
                '3/8" Brass Coupling 150#',
                "Pipe Fitting",
                "BRS-CPLG-038-150",
                "ABC Corporation",
                "conflicted"
            )}

        </section>

        <section id="productDetailArea"></section>
    `;

    const search = document.getElementById("productSearch");
    const filter = document.getElementById("trustFilter");

    function applyProductFilters() {
        const query = (search?.value || "").toLowerCase();
        const state = filter?.value || "All trust states";

        document.querySelectorAll(".product-row").forEach((row) => {
            const matchesText = row.textContent.toLowerCase().includes(query);
            const matchesState =
                state === "All trust states" ||
                row.textContent.toLowerCase().includes(state.toLowerCase());

            row.style.display = matchesText && matchesState ? "" : "none";
        });
    }

    search?.addEventListener("input", applyProductFilters);
    filter?.addEventListener("change", applyProductFilters);
}


function productRow(
    name,
    description,
    mpn,
    manufacturer,
    state
) {

    const labels = {

        verified: "✓ VERIFIED",

        conflicted: "! CONFLICTED",

        unsupported: "○ UNSUPPORTED"

    };


    return `

        <div class="product-row">

            <div>

                <strong>${name}</strong>

                <small>${description}</small>

            </div>

            <span>${mpn}</span>

            <span>${manufacturer}</span>

            <span class="badge ${state}">
                ${labels[state]}
            </span>

        </div>

    `;

}


/* =========================================================
   REVIEW QUEUE
========================================================= */

function renderReviewQueue() {

    content.innerHTML = `

        ${pageHeader(
            "HUMAN-IN-THE-LOOP",
            "Review Queue",
            "Resolve conflicts and review values that SourceTrue cannot safely verify."
        )}

        <section class="review-summary">

            <div class="review-count">
                <span>AWAITING HUMAN REVIEW</span>
                <strong>66</strong>
            </div>

            <div class="review-count">
                <span>HIGH PRIORITY</span>
                <strong>8</strong>
            </div>

            <div class="review-count">
                <span>CONFLICTS</span>
                <strong>1</strong>
            </div>

        </section>

        <section class="panel">

            <div class="panel-header">
                <div>
                    <h2>Items requiring attention</h2>
                    <p>AI never silently resolves conflicting evidence.</p>
                </div>
            </div>

            <div class="review-card">

                <div>
                    <span class="badge conflicted">! CONFLICTED</span>

                    <h3>DCB518ASTS06G — Grit</h3>

                    <p>
                        Manufacturer website reports <strong>80</strong>,
                        while the official technical data sheet reports
                        <strong>60</strong>.
                    </p>
                </div>

                <button
                    class="primary-button"
                    onclick="openReviewDetail()"
                >
                    Review Evidence
                </button>

            </div>

            <div class="review-card">

                <div>
                    <span class="badge unsupported">○ UNSUPPORTED</span>

                    <h3>PDSH4816AF — Product Name</h3>

                    <p>
                        Parsed from the description, but manufacturer
                        confirmation is unavailable.
                    </p>
                </div>

                <button
                    class="secondary-button"
                    onclick="showReviewMessage('PDSH4816AF Product Name')"
                >
                    Inspect
                </button>

            </div>

        </section>

        <section id="reviewDetailArea"></section>
    `;
}


/* =========================================================
   EVIDENCE
========================================================= */

function renderEvidence() {

    content.innerHTML = `

        ${pageHeader(
            "TRACEABILITY",
            "Evidence",
            "Every extracted value is anchored to a source excerpt and locator."
        )}


        <section class="hero">

            <div class="hero-content">

                <p class="hero-eyebrow">
                    SOURCE EXCERPT AND LOCATOR
                </p>

                <h2>
                    Evidence trails, not assertions.
                </h2>

                <p>
                    Every attribute links back to the exact excerpt
                    and locator it came from.
                </p>

            </div>

        </section>


        <section class="stats-grid">

            <div class="stat-card">
                <p>SOURCE EXCERPTS</p>
                <h3>86</h3>
                <span>Traceable evidence records</span>
            </div>

            <div class="stat-card">
                <p>EVIDENCE COVERAGE</p>
                <h3>94%</h3>

                <div class="progress">
                    <div style="width:94%"></div>
                </div>
            </div>

            <div class="stat-card">
                <p>ATTRIBUTES WITHOUT EVIDENCE</p>
                <h3>62</h3>
                <span>Withheld rather than guessed</span>
            </div>

        </section>


        <div class="search-full">

            🔎 Search evidence excerpts or attributes

        </div>


        ${evidenceProduct()}

    `;

}


function evidenceProduct() {

    return `

        <section class="panel evidence-product">

            <div class="evidence-product-header">

                <div>

                    <h2>
                        DCB518ASTS06G Diablo 1/2"x18"
                        - Sanding Belt 6pc
                    </h2>

                    <p>
                        Freud America, Inc.
                    </p>

                </div>

                <span class="badge unsupported">
                    ○ UNSUPPORTED
                </span>

            </div>


            ${evidenceCard(
                "MPN",
                "DCB518ASTS06G",
                "Input record",
                "100%",
                "Direct input (no external proof)"
            )}


            ${evidenceCard(
                "Manufacturer",
                "Freud America, Inc.",
                "Manufacturer website",
                "95%",
                "Manufacturer source"
            )}


            ${evidenceCard(
                "Brand",
                "Diablo",
                "Manufacturer website",
                "95%",
                "Manufacturer source"
            )}


            <div class="evidence-conflict">

                <h3>Grit</h3>

                <span class="badge conflicted">
                    ! CONFLICTED
                </span>

                <div class="evidence-sources">

                    <div>

                        <strong>Source A · Manufacturer website</strong>

                        <p>
                            Specifications — Grit: <b>80</b>
                        </p>

                        <small>
                            Source authority: 95%
                        </small>

                    </div>


                    <div>

                        <strong>Source B · Official spec sheet</strong>

                        <p>
                            Technical data sheet — Grit: <b>60</b>
                        </p>

                        <small>
                            Source authority: 95%
                        </small>

                    </div>

                </div>

            </div>

        </section>

    `;

}


function evidenceCard(
    attribute,
    value,
    source,
    authority,
    evidenceClass
) {

    return `

        <div class="evidence-card">

            <div class="evidence-card-heading">

                <strong>${attribute}</strong>

                <span class="badge verified">
                    ✓ VERIFIED
                </span>

            </div>


            <div class="source-box">

                <span>SOURCE A · ${source}</span>

                <blockquote>
                    ${value}
                </blockquote>

                <div class="source-meta">

                    <span>
                        Extracted value:
                        <b>${value}</b>
                    </span>

                    <span>
                        Source authority:
                        <b>${authority}</b>
                    </span>

                </div>

                <small>
                    Evidence class: ${evidenceClass}
                </small>

            </div>

        </div>

    `;

}


/* =========================================================
   TRUST AUDIT
========================================================= */

function renderTrustAudit() {

    content.innerHTML = `

        ${pageHeader(
            "TRUST LAYER",
            "Trust Audit Explorer",
            "Every attribute decision the pipeline made — with its value, evidence, source and reason."
        )}


        <section class="stats-grid audit-stats">

            <div class="stat-card">

                <p>DECISIONS RECORDED</p>

                <h3>123</h3>

                <span>All evaluated attributes</span>

            </div>


            <div class="stat-card">

                <p>VERIFIED VALUES</p>

                <h3 class="green-text">26</h3>

                <span>Accepted by trust engine</span>

            </div>


            <div class="stat-card">

                <p>AWAITING A HUMAN</p>

                <h3 class="orange-text">66</h3>

                <span>Requires review</span>

            </div>


            <div class="stat-card">

                <p>ROWS IN VIEW</p>

                <h3>123</h3>

                <span>Current filtered view</span>

            </div>

        </section>


        <div class="audit-filters">

            <input
                class="form-input"
                placeholder="Search MPN, product or attribute"
            >

            <select class="form-input">
                <option>All products</option>
            </select>

            <select class="form-input">
                <option>All trust states</option>
            </select>

            <select class="form-input">
                <option>All source types</option>
            </select>

            <select class="form-input">
                <option>Any confidence</option>
            </select>

        </div>


        <section class="panel audit-table">

            ${auditRow(
                "DCB518ASTS06G Diablo",
                "Grit",
                "Withheld",
                "conflicted",
                "50%",
                "Reliable sources disagree — human review required."
            )}


            ${auditRow(
                "3M 775L Stikit Film P120",
                "MPN",
                "3MABR-7100045865",
                "verified",
                "98%",
                "Backed by acceptable manufacturer evidence."
            )}


            ${auditRow(
                "3M 775L Stikit Film P120",
                "Product Description",
                "3M 775L Stikit Film P120 - Cubitron II 50 Disc/Box",
                "verified",
                "98%",
                "Backed by acceptable manufacturer evidence."
            )}


            ${auditRow(
                "PDSH4816AF Dishwasher SS",
                "Product Name",
                "Withheld",
                "unsupported",
                "9%",
                "Parsed from description; requires manufacturer confirmation."
            )}

        </section>

    `;

}


function auditRow(
    product,
    attribute,
    value,
    state,
    confidence,
    reason
) {

    const labels = {

        verified: "✓ VERIFIED",

        conflicted: "! CONFLICTED",

        unsupported: "○ UNSUPPORTED"

    };


    return `

        <div class="audit-row">

            <div>

                <strong>${product}</strong>

                <small>${attribute}</small>

            </div>


            <div>

                <strong>${value}</strong>

                <small>ATTRIBUTE</small>

            </div>


            <span class="badge ${state}">
                ${labels[state]}
            </span>


            <strong class="confidence">
                ${confidence}
            </strong>


            <div class="audit-reason">

                ${reason}

            </div>


            <button class="secondary-button">
                Evidence
            </button>

        </div>

    `;

}


/* =========================================================
   ANALYTICS
========================================================= */

function renderAnalytics() {

    content.innerHTML = `

        ${pageHeader(
            "EVALUATION",
            "Analytics",
            "Quality is measured against a golden validation set."
        )}


        <section class="hero analytics-hero">

            <div class="hero-content">

                <p class="hero-eyebrow">
                    EVALUATION
                </p>

                <h2>
                    Quality you can measure.
                </h2>

                <p>
                    Accuracy, compliance and evidence coverage
                    tracked against a golden set.
                </p>

            </div>

        </section>


        <section class="analytics-grid">

            ${metricCard(
                "FIELD ACCURACY",
                "92.4%",
                "+2.1",
                "Extracted values matching the golden validation set"
            )}

            ${metricCard(
                "LOV COMPLIANCE",
                "97%",
                "+1.4",
                "Values conforming to the approved list"
            )}

            ${metricCard(
                "UOM COMPLIANCE",
                "98%",
                "+0.6",
                "Measurements normalized to standard units"
            )}

            ${metricCard(
                "EVIDENCE COVERAGE",
                "94%",
                "+3.2",
                "Attributes linked to at least one traceable source"
            )}

            ${metricCard(
                "CONFLICT DETECTION",
                "89%",
                "+4.8",
                "Known source disagreements surfaced"
            )}

            ${metricCard(
                "UNSUPPORTED VALUE RATE",
                "14%",
                "-1.9",
                "Attributes withheld because no reliable source was found"
            )}

        </section>


        <section class="analytics-bottom">

            <div class="panel chart-panel">

                <div class="panel-header">

                    <div>

                        <h2>
                            Accuracy & coverage trend
                        </h2>

                        <p>
                            Last six evaluation cycles
                        </p>

                    </div>

                </div>


                <div class="fake-chart">

                    <div class="chart-line accuracy-line"></div>

                    <div class="chart-line coverage-line"></div>

                    <div class="chart-labels">

                        <span>W1</span>
                        <span>W2</span>
                        <span>W3</span>
                        <span>W4</span>
                        <span>W5</span>
                        <span>W6</span>

                    </div>

                </div>

            </div>


            <div class="panel distribution-panel">

                <div class="panel-header">

                    <div>

                        <h2>Trust distribution</h2>

                        <p>
                            Share of assessed attributes
                        </p>

                    </div>

                </div>


                <div class="distribution-bar">

                    <div></div>
                    <div></div>
                    <div></div>

                </div>


                <div class="distribution-item">

                    <span>
                        <i class="green-dot"></i>
                        Verified
                    </span>

                    <strong>21%</strong>

                </div>


                <div class="distribution-item">

                    <span>
                        <i class="orange-dot"></i>
                        Conflicted
                    </span>

                    <strong>1%</strong>

                </div>


                <div class="distribution-item">

                    <span>
                        <i class="gray-dot"></i>
                        Unsupported
                    </span>

                    <strong>78%</strong>

                </div>

            </div>

        </section>

    `;

}


function metricCard(
    title,
    value,
    change,
    description
) {

    return `

        <div class="metric-card">

            <p>${title}</p>

            <div>

                <strong>${value}</strong>

                <span>${change}</span>

            </div>

            <div class="progress">

                <div style="width:${parseFloat(value)}%"></div>

            </div>

            <small>
                ${description}
            </small>

        </div>

    `;

}


/* =========================================================
   SETTINGS
========================================================= */

function renderSettings() {

    content.innerHTML = `

        ${pageHeader(
            "CONFIGURATION",
            "Settings",
            "Configure how SourceTrue handles evidence, trust and human review."
        )}

        <section class="settings-layout">

            <div class="panel settings-menu">

                <button
                    class="settings-option active"
                    data-settings-tab="trust"
                >
                    Trust Rules
                </button>

                <button
                    class="settings-option"
                    data-settings-tab="evidence"
                >
                    Evidence Sources
                </button>

                <button
                    class="settings-option"
                    data-settings-tab="confidence"
                >
                    Confidence
                </button>

                <button
                    class="settings-option"
                    data-settings-tab="review"
                >
                    Review Workflow
                </button>

            </div>

            <div
                class="panel settings-content"
                id="settingsContent"
            ></div>

        </section>

    `;

    const settingsContent =
        document.getElementById("settingsContent");

    const settingsOptions =
        document.querySelectorAll(".settings-option");


    function renderSettingsTab(tab) {

        if (!settingsContent) return;


        /* =====================================================
           TRUST RULES
        ===================================================== */

        if (tab === "trust") {

            settingsContent.innerHTML = `

                <div class="panel-header">

                    <div>

                        <h2>Trust Rules</h2>

                        <p>
                            Rules determine when an attribute can be published.
                        </p>

                    </div>

                </div>

                ${setting(
                    "Require acceptable evidence",
                    "Never publish an attribute without a traceable source.",
                    true
                )}

                ${setting(
                    "Surface source conflicts",
                    "Do not silently resolve disagreement between reliable sources.",
                    true
                )}

                ${setting(
                    "Allow inferred values",
                    "Inferred values remain unsupported unless independently verified.",
                    false
                )}

                ${setting(
                    "Require human review for conflicts",
                    "Send conflicting values to the review queue.",
                    true
                )}

            `;

            return;
        }


        /* =====================================================
           EVIDENCE SOURCES
        ===================================================== */

        if (tab === "evidence") {

            settingsContent.innerHTML = `

                <div class="panel-header">

                    <div>

                        <h2>Evidence Sources</h2>

                        <p>
                            Configure which sources are considered acceptable
                            evidence for product attributes.
                        </p>

                    </div>

                </div>

                ${setting(
                    "Manufacturer websites",
                    "Treat official manufacturer pages as high-authority sources.",
                    true
                )}

                ${setting(
                    "Official technical documents",
                    "Allow official specification sheets and technical documents.",
                    true
                )}

                ${setting(
                    "Third-party sources",
                    "Allow non-manufacturer sources as supporting evidence.",
                    false
                )}

                ${setting(
                    "Require source locator",
                    "Every accepted value should retain a traceable source location.",
                    true
                )}

            `;

            return;
        }


        /* =====================================================
           CONFIDENCE
        ===================================================== */

        if (tab === "confidence") {

            settingsContent.innerHTML = `

                <div class="panel-header">

                    <div>

                        <h2>Confidence</h2>

                        <p>
                            Define how candidate confidence is interpreted
                            before deterministic validation.
                        </p>

                    </div>

                </div>

                <div class="setting-row">

                    <div>

                        <strong>High confidence threshold</strong>

                        <p>
                            Candidate values above this threshold can proceed
                            to validation with higher priority.
                        </p>

                    </div>

                    <strong>90%</strong>

                </div>


                <div class="setting-row">

                    <div>

                        <strong>Medium confidence threshold</strong>

                        <p>
                            Values in this range require additional evidence
                            before publication.
                        </p>

                    </div>

                    <strong>70%</strong>

                </div>


                <div class="setting-row">

                    <div>

                        <strong>Low confidence handling</strong>

                        <p>
                            Low-confidence values remain unsupported until
                            independently verified.
                        </p>

                    </div>

                    <span class="badge unsupported">
                        WITHHOLD
                    </span>

                </div>

            `;

            return;
        }


        /* =====================================================
           REVIEW WORKFLOW
        ===================================================== */

        if (tab === "review") {

            settingsContent.innerHTML = `

                <div class="panel-header">

                    <div>

                        <h2>Review Workflow</h2>

                        <p>
                            Configure how conflicts and unsupported values
                            move through human review.
                        </p>

                    </div>

                </div>

                ${setting(
                    "Send conflicts to review queue",
                    "Conflicting reliable sources require a human decision.",
                    true
                )}

                ${setting(
                    "Allow human override",
                    "Authorized reviewers can accept an evidence-backed value.",
                    true
                )}

                ${setting(
                    "Preserve decision audit trail",
                    "Record the selected value and reason for every human decision.",
                    true
                )}

                ${setting(
                    "Auto-publish after review",
                    "Publish an accepted value after human review is completed.",
                    false
                )}

            `;

            return;
        }

    }


    /* =====================================================
       SIDEBAR CLICK HANDLERS
    ===================================================== */

    settingsOptions.forEach(option => {

        option.addEventListener("click", function () {

            settingsOptions.forEach(item => {
                item.classList.remove("active");
            });

            this.classList.add("active");

            renderSettingsTab(
                this.dataset.settingsTab
            );

        });

    });


    /* Initial tab */

    renderSettingsTab("trust");

}

function setting(title, description, enabled) {

    return `

        <div class="setting-row">

            <div>

                <strong>${title}</strong>

                <p>${description}</p>

            </div>


            <button
                class="toggle ${enabled ? "on" : ""}"
                onclick="this.classList.toggle('on')"
            >

                <span></span>

            </button>

        </div>

    `;

}


/* =========================================================
   INITIAL STATE
========================================================= */

console.log("SourceTrue application loaded successfully.");

/* =========================================================
   INTERACTION HELPERS
   These handlers power the demo flow after pages are rendered.
========================================================= */

function setActiveNav(pageName) {

    navItems.forEach((nav) => {

        const text =
            nav.querySelector("span:last-child")?.textContent.trim();

        nav.classList.toggle("active", text === pageName);

    });
}


function goToPage(pageName) {

    setActiveNav(pageName);
    navigateTo(pageName);

}


/* =========================================================
   DATASET UPLOAD + PROCESSING DEMO
========================================================= */

function openDatasetPicker() {

    const fileInput = document.createElement("input");

    fileInput.type = "file";
    fileInput.accept = ".xlsx,.xls,.csv";
    fileInput.style.display = "none";

    document.body.appendChild(fileInput);

    fileInput.addEventListener("change", function () {

        const file = fileInput.files?.[0];

        if (!file) {
            fileInput.remove();
            return;
        }

        startBatchProcessing(file);
        fileInput.remove();

    });

    fileInput.click();
}


function startBatchProcessing(file) {

    const runArea = document.getElementById("batchRunArea");

    if (!runArea) return;

    const fileName = file.name;

    runArea.innerHTML = `

        <section class="panel processing-card batch-processing-card">

            <div class="processing-header">

                <div class="spinner"></div>

                <div>
                    <p class="eyebrow">TRUST PIPELINE RUNNING</p>
                    <h2>Processing ${fileName}</h2>
                    <p class="muted">
                        SourceTrue is validating records and attaching evidence.
                    </p>
                </div>

                <strong id="batchPercent">0%</strong>

            </div>

            <div class="progress">
                <div id="batchProgressBar" style="width:0%"></div>
            </div>

            <div class="batch-steps">

                <div id="batchStep1">○ Dataset uploaded</div>
                <div id="batchStep2">○ Products identified</div>
                <div id="batchStep3">○ Attributes extracted</div>
                <div id="batchStep4">○ Evidence matched</div>
                <div id="batchStep5">○ Trust decisions generated</div>

            </div>

        </section>
    `;

    const steps = [
        { pct: 15, id: "batchStep1", label: "Dataset uploaded" },
        { pct: 35, id: "batchStep2", label: "Products identified" },
        { pct: 55, id: "batchStep3", label: "Attributes extracted" },
        { pct: 78, id: "batchStep4", label: "Evidence matched" },
        { pct: 100, id: "batchStep5", label: "Trust decisions generated" }
    ];

    let index = 0;

    function advance() {

        const step = steps[index];

        if (!step) {
            finishBatchProcessing(fileName);
            return;
        }

        const bar = document.getElementById("batchProgressBar");
        const percent = document.getElementById("batchPercent");
        const stepElement = document.getElementById(step.id);

        if (bar) bar.style.width = `${step.pct}%`;
        if (percent) percent.textContent = `${step.pct}%`;
        if (stepElement) {
            stepElement.textContent = `✓ ${step.label}`;
            stepElement.classList.add("completed");
        }

        index += 1;

        setTimeout(advance, 650);
    }

    advance();
}


function finishBatchProcessing(fileName) {

    const runArea = document.getElementById("batchRunArea");

    if (!runArea) return;

    runArea.innerHTML = `

        <section class="panel result-panel batch-complete">

            <div class="result-header">

                <div>

                    <p class="eyebrow">BATCH COMPLETE</p>

                    <h2>Dataset processed successfully.</h2>

                    <p class="muted">
                        ${fileName} · 17 product records evaluated.
                    </p>

                </div>

                <span class="badge verified">✓ COMPLETED</span>

            </div>

            <div class="result-grid">

                <div class="result-attribute">
                    <span>Products processed</span>
                    <strong>17</strong>
                    <small>100% of the demo batch</small>
                </div>

                <div class="result-attribute">
                    <span>Verified attributes</span>
                    <strong>26</strong>
                    <small>Evidence-backed values</small>
                </div>

                <div class="result-attribute conflicted-box">
                    <span>Needs human review</span>
                    <strong>1</strong>
                    <small>Conflicting Grit evidence</small>
                    <span class="badge conflicted">! CONFLICTED</span>
                </div>

                <div class="result-attribute">
                    <span>Unsupported</span>
                    <strong>96</strong>
                    <small>Withheld rather than guessed</small>
                </div>

            </div>

            <div class="result-actions">

                <button
                    class="primary-button"
                    onclick="goToPage('Products')"
                >
                    View Products
                </button>

                <button
                    class="secondary-button"
                    onclick="goToPage('Review Queue')"
                >
                    Review Conflicts
                </button>

            </div>

        </section>
    `;

    const name = document.getElementById("lastDatasetName");
    const meta = document.getElementById("lastDatasetMeta");
    const status = document.getElementById("batchStatus");
    const progress = document.getElementById("batchProgressText");
    const rows = document.getElementById("batchRows");
    const rowsText = document.getElementById("batchRowsText");
    const processed = document.getElementById("batchProcessed");

    if (name) name.textContent = fileName;
    if (meta) meta.textContent = "17 products · Latest demo run";
    if (status) status.textContent = "✓ COMPLETED";
    if (progress) progress.textContent = "17 / 17";
    if (rows) rows.textContent = "17";
    if (rowsText) rowsText.textContent = "Latest uploaded dataset";
    if (processed) processed.textContent = "17";
}


/* =========================================================
   PRODUCT DETAIL
========================================================= */

function showProductDetail(mpn = "DCB518ASTS06G") {

    const area = document.getElementById("productDetailArea");

    if (!area) {
        goToPage("Products");
        setTimeout(() => showProductDetail(mpn), 50);
        return;
    }

    area.innerHTML = `

        <section class="panel result-panel">

            <div class="result-header">

                <div>

                    <p class="eyebrow">PRODUCT INTELLIGENCE</p>

                    <h2>DCB518ASTS06G Diablo 1/2"x18" - Sanding Belt 6pc</h2>

                    <p class="muted">
                        Freud America, Inc. · MPN: ${mpn}
                    </p>

                </div>

                <span class="badge conflicted">! CONFLICTED</span>

            </div>

            <div class="result-grid">

                <div class="result-attribute">
                    <span>Manufacturer</span>
                    <strong>Freud America, Inc.</strong>
                    <small>Manufacturer website · 95% authority</small>
                </div>

                <div class="result-attribute">
                    <span>Brand</span>
                    <strong>Diablo</strong>
                    <small>Manufacturer source · 95% authority</small>
                </div>

                <div class="result-attribute">
                    <span>MPN</span>
                    <strong>${mpn}</strong>
                    <small>Direct input + manufacturer evidence</small>
                </div>

                <div class="result-attribute conflicted-box">
                    <span>Grit</span>
                    <strong>WITHHELD</strong>
                    <small>Sources disagree: 80 vs 60</small>
                    <span class="badge conflicted">! CONFLICTED</span>
                </div>

                <div class="result-attribute">
                    <span>Dimension</span>
                    <strong>1/2"</strong>
                    <small>Inferred from description · 35% support</small>
                    <span class="badge unsupported">○ UNSUPPORTED</span>
                </div>

                <div class="result-attribute">
                    <span>Evidence coverage</span>
                    <strong>94%</strong>
                    <small>Attributes linked to traceable sources</small>
                </div>

            </div>

            <div class="result-actions">

                <button
                    class="primary-button"
                    onclick="goToPage('Evidence')"
                >
                    View Evidence
                </button>

                <button
                    class="secondary-button"
                    onclick="goToPage('Review Queue')"
                >
                    Send to Review
                </button>

            </div>

        </section>
    `;

    area.scrollIntoView({ behavior: "smooth", block: "start" });
}


/* =========================================================
   HUMAN REVIEW DETAIL
========================================================= */

function openReviewDetail() {

    const area = document.getElementById("reviewDetailArea");

    if (!area) return;

    area.innerHTML = `

        <section class="panel review-detail">

            <div class="panel-header">

                <div>

                    <p class="eyebrow">HUMAN DECISION REQUIRED</p>

                    <h2>Grit — DCB518ASTS06G</h2>

                    <p>
                        SourceTrue found two reliable but conflicting values.
                    </p>

                </div>

                <span class="badge conflicted">! CONFLICTED</span>

            </div>

            <div class="evidence-sources">

                <div class="source-box">

                    <strong>Source A · Manufacturer website</strong>

                    <p>Specifications — Grit: <b>80</b></p>

                    <small>Source authority: 95%</small>

                </div>

                <div class="source-box">

                    <strong>Source B · Official spec sheet</strong>

                    <p>Technical data sheet — Grit: <b>60</b></p>

                    <small>Source authority: 95%</small>

                </div>

            </div>

            <div class="result-actions">

                <button
                    class="primary-button"
                    onclick="resolveReview('80')"
                >
                    Accept 80
                </button>

                <button
                    class="secondary-button"
                    onclick="resolveReview('60')"
                >
                    Accept 60
                </button>

                <button
                    class="secondary-button"
                    onclick="resolveReview('withhold')"
                >
                    Keep Withheld
                </button>

            </div>

            <div id="reviewDecisionMessage"></div>

        </section>
    `;

    area.scrollIntoView({ behavior: "smooth", block: "start" });
}


function resolveReview(decision) {

    const message = document.getElementById("reviewDecisionMessage");

    if (!message) return;

    const text =
        decision === "withhold"
            ? "Decision recorded: Grit remains WITHHELD."
            : `Decision recorded: Grit = ${decision}.`;

    message.innerHTML = `
        <div class="processing-card">
            <strong>✓ Human decision recorded</strong>
            <p>${text} The audit trail has been preserved.</p>
        </div>
    `;
}


function showReviewMessage(item) {

    const area = document.getElementById("reviewDetailArea");

    if (!area) return;

    area.innerHTML = `
        <section class="panel processing-card">
            <strong>Review required</strong>
            <p>${item} cannot be verified from an acceptable manufacturer source.</p>
        </section>
    `;

    area.scrollIntoView({ behavior: "smooth", block: "start" });
}


/* =========================================================
   GLOBAL BUTTON ROUTING
========================================================= */

document.addEventListener("click", function (event) {

    const button = event.target.closest("button");

    if (!button) return;

    const buttonText = button.textContent.trim();

    if (buttonText.includes("Enrich Product")) {
        goToPage("Enrich Product");
        return;
    }

    if (buttonText.includes("Upload Dataset")) {
        goToPage("Batch Processing");
        return;
    }

    if (
        buttonText === "Evidence" ||
        buttonText === "View Evidence"
    ) {
        goToPage("Evidence");
    }

});

/* =========================================================
   MOCK AI JSON INTEGRATION
   Source: mock_ai_predictions_output.json
   This is candidate AI extraction output. Trust state remains
   pending until the validation/backend layer supplies it.
========================================================= */

let sourceTrueMockData = null;
let sourceTrueDataStatus = "LOADING";

async function loadSourceTrueMockData() {
    try {
        const response = await fetch("mock_ai_predictions_output.json", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        sourceTrueMockData = await response.json();
        sourceTrueDataStatus = "READY";

        console.log(
            `SourceTrue mock AI data loaded: ${sourceTrueMockData.items?.length || 0} items`
        );
    } catch (error) {
        sourceTrueDataStatus = "ERROR";

        console.warn(
            "SourceTrue could not load mock_ai_predictions_output.json. " +
            "Keep the JSON file in the same folder as index.html/script.js and run with Live Server.",
            error
        );
    }
}

function getMockProductByMPN(mpn) {
    if (!sourceTrueMockData?.items) return null;

    return sourceTrueMockData.items.find(
        item => item.Mfg_Part_Num?.toLowerCase() === mpn.toLowerCase()
    ) || null;
}

function getMockProducts() {
    return sourceTrueMockData?.items || [];
}

function candidateTrustLabel(item) {
    const row = item?.csv_row || {};

    if (row.trust_state) {
        return row.trust_state;
    }

    return "PENDING VALIDATION";
}

function candidateTrustClass(item) {
    const state = candidateTrustLabel(item).toUpperCase();

    if (state.includes("VERIFIED")) return "verified";
    if (state.includes("CONFLICT")) return "conflicted";
    if (state.includes("UNSUPPORTED")) return "unsupported";

    return "pending";
}


/* ---------------------------------------------------------
   JSON-BACKED ENRICHMENT
--------------------------------------------------------- */

function startEnrichment() {

    const mpn =
        document.getElementById("mpnInput").value.trim()
        || "PDSH4816AF";

    const descriptionInput =
        document.getElementById("descriptionInput").value.trim();

    const result =
        document.getElementById("enrichmentResult");

    if (!result) return;

    const item = getMockProductByMPN(mpn);

    const description =
        descriptionInput ||
        item?.Part_Desc ||
        "Product description unavailable";

    result.innerHTML = `
        <div class="processing-card">
            <div class="spinner"></div>
            <div>
                <strong>Enriching ${mpn}...</strong>
                <p>
                    Reading AI candidate extraction and preparing it
                    for deterministic validation.
                </p>
            </div>
        </div>
    `;

    setTimeout(() => {

        if (!item) {
            result.innerHTML = `
                <div class="panel result-panel">
                    <div class="result-header">
                        <div>
                            <p class="eyebrow">NO MOCK MATCH</p>
                            <h2>${description}</h2>
                            <p class="muted">MPN: ${mpn}</p>
                        </div>
                        <span class="badge unsupported">
                            ○ PENDING VALIDATION
                        </span>
                    </div>

                    <p>
                        No matching record was found in
                        <strong>mock_ai_predictions_output.json</strong>.
                        The backend integration can supply this product later.
                    </p>
                </div>
            `;
            return;
        }

        const row = item.csv_row || {};
        const raw = item.raw_extraction || {};

        const manufacturer =
            row.pred_manufacturer || "Not extracted";

        const brand =
            row.pred_brand || "Not extracted";

        const classpath =
            row.pred_classpath || "Not available";

        const shortDescription =
            row.pred_short_description || description;

        const confidence =
            Math.round((Number(row.confidence) || 0) * 100);

        const finish =
            raw.finish_color?.value || "Not extracted";

        const displayStatus =
            raw.display_status?.value || "Not extracted";

        const evidence =
            row.evidence || "No evidence supplied";

        const trustLabel =
            candidateTrustLabel(item);

        const trustClass =
            candidateTrustClass(item);

        result.innerHTML = `
            <div class="panel result-panel">

                <div class="result-header">

                    <div>
                        <p class="eyebrow">
                            AI CANDIDATE EXTRACTION
                        </p>

                        <h2>${shortDescription}</h2>

                        <p class="muted">
                            MPN: ${row.pred_mpn || mpn}
                        </p>
                    </div>

                    <span class="badge ${trustClass}">
                        ${trustClass === "pending"
                            ? "◌ PENDING VALIDATION"
                            : trustLabel}
                    </span>

                </div>

                <div class="result-grid">

                    <div class="result-attribute">
                        <span>Manufacturer</span>
                        <strong>${manufacturer}</strong>
                        <small>
                            AI candidate · confidence ${
                                raw.manufacturer?.confidence
                                    ? Math.round(raw.manufacturer.confidence * 100) + "%"
                                    : "0%"
                            }
                        </small>
                    </div>

                    <div class="result-attribute">
                        <span>Brand</span>
                        <strong>${brand}</strong>
                        <small>
                            AI candidate · confidence ${
                                raw.brand?.confidence
                                    ? Math.round(raw.brand.confidence * 100) + "%"
                                    : "0%"
                            }
                        </small>
                    </div>

                    <div class="result-attribute">
                        <span>Classpath</span>
                        <strong>${classpath}</strong>
                        <small>
                            Candidate taxonomy from AI extraction
                        </small>
                    </div>

                    <div class="result-attribute">
                        <span>Finish / Color</span>
                        <strong>${finish}</strong>
                        <small>
                            Evidence: ${
                                raw.finish_color?.evidence || "none"
                            }
                        </small>
                    </div>

                    <div class="result-attribute">
                        <span>Display Status</span>
                        <strong>${displayStatus}</strong>
                        <small>
                            Evidence: ${
                                raw.display_status?.evidence || "none"
                            }
                        </small>
                    </div>

                    <div class="result-attribute">
                        <span>AI Confidence</span>
                        <strong>${confidence}%</strong>
                        <small>
                            Candidate confidence — not final trust score
                        </small>
                    </div>

                </div>

                <div class="evidence-strip">

                    <strong>Evidence captured</strong>

                    <span>${evidence}</span>

                    <div class="progress">
                        <div style="width:${confidence}%"></div>
                    </div>

                </div>

                <div class="processing-card">
                    <strong>Next stage: deterministic validation</strong>
                    <p>
                        This JSON contains AI extraction candidates.
                        Validation, LOV/UOM checks and final trust state
                        must come from the validation/integration layer.
                    </p>
                </div>

            </div>
        `;

    }, 700);
}


/* ---------------------------------------------------------
   JSON-BACKED PRODUCTS
--------------------------------------------------------- */

function renderProducts() {

    const products = getMockProducts();

    content.innerHTML = `
        ${pageHeader(
            "PRODUCT CATALOGUE",
            "Products",
            "Browse AI-extracted candidate records before deterministic validation."
        )}

        <div class="toolbar">

            <input
                class="form-input"
                id="productSearch"
                placeholder="Search products or MPN..."
            >

            <select class="form-input" id="trustFilter">
                <option value="All">All states</option>
                <option value="Pending">Pending validation</option>
                <option value="Verified">Verified</option>
                <option value="Conflicted">Conflicted</option>
                <option value="Unsupported">Unsupported</option>
            </select>

        </div>

        <section class="panel product-table">

            <div class="table-header">
                <span>PRODUCT</span>
                <span>MPN</span>
                <span>MANUFACTURER</span>
                <span>STATE</span>
            </div>

            <div id="jsonProductRows"></div>

        </section>
    `;

    renderJSONProductRows(products);

    const search = document.getElementById("productSearch");
    const filter = document.getElementById("trustFilter");

    function applyFilters() {
        const query = search.value.toLowerCase().trim();
        const selected = filter.value;

        const filtered = products.filter(item => {

            const row = item.csv_row || {};
            const state = candidateTrustLabel(item).toLowerCase();

            const matchesSearch =
                !query ||
                item.Mfg_Part_Num.toLowerCase().includes(query) ||
                item.Part_Desc.toLowerCase().includes(query) ||
                (row.pred_manufacturer || "").toLowerCase().includes(query);

            const matchesState =
                selected === "All" ||
                (selected === "Pending" && state.includes("pending")) ||
                (selected === "Verified" && state.includes("verified")) ||
                (selected === "Conflicted" && state.includes("conflicted")) ||
                (selected === "Unsupported" && state.includes("unsupported"));

            return matchesSearch && matchesState;
        });

        renderJSONProductRows(filtered);
    }

    search?.addEventListener("input", applyFilters);
    filter?.addEventListener("change", applyFilters);
}

function renderJSONProductRows(products) {

    const container = document.getElementById("jsonProductRows");

    if (!container) return;

    if (!products.length) {
        container.innerHTML = `
            <div class="empty-state">
                <h2>No matching products</h2>
                <p>Try a different search or trust-state filter.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = products.map(item => {

        const row = item.csv_row || {};
        const stateClass = candidateTrustClass(item);
        const stateLabel = candidateTrustLabel(item);

        return `
            <div class="product-row">

                <div>
                    <strong>${item.Part_Desc}</strong>
                    <small>${row.pred_classpath || "Classpath pending"}</small>
                </div>

                <span>${item.Mfg_Part_Num}</span>

                <span>${row.pred_manufacturer || "Not extracted"}</span>

                <span class="badge ${stateClass}">
                    ${stateClass === "pending"
                        ? "◌ PENDING"
                        : stateLabel}
                </span>

            </div>
        `;

    }).join("");
}


/* ---------------------------------------------------------
   JSON-BACKED BATCH PROCESSING
--------------------------------------------------------- */

function renderBatchProcessing() {

    const count = getMockProducts().length;

    content.innerHTML = `
        ${pageHeader(
            "BATCH WORKSPACE",
            "Batch Processing",
            "Process product records while preserving the AI → validation → trust workflow."
        )}

        <section class="panel upload-panel">

            <div class="upload-zone">

                <div class="upload-icon">↑</div>

                <h2>Upload product dataset</h2>

                <p>
                    Upload your CSV or Excel dataset to begin processing.
                </p>

                <button
                    class="secondary-button"
                    onclick="openDatasetPicker()"
                >
                    Choose Dataset
                </button>

                <small>
                    Supported: .xlsx · .xls · .csv
                </small>

            </div>

        </section>

        <section class="panel">

            <div class="panel-header">

                <div>
                    <h2>AI extraction payload</h2>
                    <p>
                        ${count} candidate records loaded from
                        <strong>mock_ai_predictions_output.json</strong>
                    </p>
                </div>

                <span class="badge verified">
                    ✓ JSON READY
                </span>

            </div>

            <div class="batch-row">

                <div>
                    <strong>Dishwasher category</strong>
                    <small>
                        Owner: ${sourceTrueMockData?.owner || "AI/ML Extraction"}
                    </small>
                </div>

                <span>
                    ${count} records
                </span>

                <button
                    class="primary-button"
                    onclick="simulateMockBatchProcessing()"
                >
                    Run Validation Demo
                </button>

            </div>

        </section>

        <section id="batchRunArea"></section>

        <section class="stats-grid batch-stats">

            <div class="stat-card">
                <p>AI RECORDS</p>
                <h3>${count}</h3>
                <span>Candidate records from teammate JSON</span>
            </div>

            <div class="stat-card">
                <p>PROCESSED</p>
                <h3 class="green-text">${count}</h3>
                <span>Loaded into frontend demo</span>
            </div>

            <div class="stat-card">
                <p>MANUFACTURER FOUND</p>
                <h3 class="green-text">${
                    getMockProducts().filter(
                        item => item.csv_row?.pred_manufacturer
                    ).length
                }</h3>
                <span>AI candidate values</span>
            </div>

            <div class="stat-card">
                <p>NO MANUFACTURER</p>
                <h3 class="orange-text">${
                    getMockProducts().filter(
                        item => !item.csv_row?.pred_manufacturer
                    ).length
                }</h3>
                <span>Requires validation / enrichment</span>
            </div>

        </section>

        <section class="panel">

            <div class="panel-header">
                <div>
                    <h2>Processing history</h2>
                    <p>Frontend demo payload</p>
                </div>
            </div>

            <div class="batch-row">

                <div>
                    <strong>mock_ai_predictions_output.json</strong>
                    <small>${count} products · AI candidate payload</small>
                </div>

                <span class="badge verified">
                    ✓ LOADED
                </span>

                <span>${count} / ${count}</span>

            </div>

        </section>
    `;
}

function simulateMockBatchProcessing() {

    const area = document.getElementById("batchRunArea");

    if (!area) return;

    let progress = 0;

    area.innerHTML = `
        <section class="panel processing-card">

            <div class="spinner"></div>

            <div style="flex:1">

                <strong>Running SourceTrue validation demo...</strong>

                <p id="batchStage">
                    Reading AI candidate records...
                </p>

                <div class="progress">
                    <div id="batchProgress" style="width:0%"></div>
                </div>

            </div>

        </section>
    `;

    const stages = [
        "Reading AI candidate records...",
        "Normalizing candidate values...",
        "Checking LOV / UOM rules...",
        "Checking evidence and contradictions...",
        "Preparing trust decisions..."
    ];

    const timer = setInterval(() => {

        progress += 20;

        const progressBar =
            document.getElementById("batchProgress");

        const stage =
            document.getElementById("batchStage");

        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }

        if (stage) {
            stage.textContent =
                stages[Math.min(progress / 20 - 1, stages.length - 1)];
        }

        if (progress >= 100) {

            clearInterval(timer);

            area.innerHTML = `
                <section class="panel result-panel">

                    <div class="result-header">

                        <div>
                            <p class="eyebrow">
                                PROCESSING COMPLETE
                            </p>

                            <h2>
                                Candidate records ready for validation
                            </h2>

                            <p class="muted">
                                ${getMockProducts().length} records loaded from
                                the AI extraction payload.
                            </p>
                        </div>

                        <span class="badge verified">
                            ✓ COMPLETE
                        </span>

                    </div>

                    <div class="result-grid">

                        <div class="result-attribute">
                            <span>AI records</span>
                            <strong>${getMockProducts().length}</strong>
                            <small>Loaded successfully</small>
                        </div>

                        <div class="result-attribute">
                            <span>Manufacturer candidates</span>
                            <strong>${
                                getMockProducts().filter(
                                    item => item.csv_row?.pred_manufacturer
                                ).length
                            }</strong>
                            <small>Non-empty predictions</small>
                        </div>

                        <div class="result-attribute">
                            <span>Average AI confidence</span>
                            <strong>${Math.round(
                                getMockProducts().reduce(
                                    (sum, item) =>
                                        sum + Number(item.csv_row?.confidence || 0),
                                    0
                                ) / Math.max(getMockProducts().length, 1) * 100
                            )}%</strong>
                            <small>Candidate confidence only</small>
                        </div>

                        <div class="result-attribute">
                            <span>Final trust</span>
                            <strong>PENDING</strong>
                            <small>Awaiting validation layer</small>
                        </div>

                    </div>

                    <div class="result-actions">

                        <button
                            class="primary-button"
                            onclick="goToPage('Products')"
                        >
                            View Products
                        </button>

                        <button
                            class="secondary-button"
                            onclick="goToPage('Trust Audit')"
                        >
                            View Trust Audit
                        </button>

                    </div>

                </section>
            `;
        }

    }, 350);
}


/* ---------------------------------------------------------
   LOAD JSON AFTER THE ORIGINAL APP IS READY
--------------------------------------------------------- */

loadSourceTrueMockData();
