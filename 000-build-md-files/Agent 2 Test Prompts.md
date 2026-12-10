# Test Prompts for Agent 2: Domain & Vertical Classifier

This test suite covers all 8 supported enterprise vertical keys, along with an edge-case multi-domain prompt. Each scenario includes the raw input text for `initiative_text`, expected classification metadata, and signal phrases.

---

## 1. Financial Services (`financial_services`)

* **Input Prompt:**
  > "We are upgrading our retail mobile banking platform to introduce automated high-yield savings pots and goal-based micro-investing tools. Our primary focus is driving deposit growth among Gen Z account holders while ensuring compliance with federal lending and disclosure requirements."

* **Expected Classification:**
  * **Detected Vertical:** Financial Services
  * **Vertical Key:** `financial_services`
  * **Target Sub-Sector:** Retail Banking / Wealth & Asset Management
  * **Expected Signals:** `"retail mobile banking"`, `"high-yield savings pots"`, `"deposit growth"`
  * **Taxonomy Binding:** `{"Domain": "financial_services"}`

---

## 2. Healthcare & Life Sciences (`healthcare`)

* **Input Prompt:**
  > "Our hospital network is deploying decentralized clinical trial sites and expanding remote patient monitoring kits for post-operative cardiac patients. We need streamlined digital intake forms to improve patient compliance and reduce 30-day readmission penalties."

* **Expected Classification:**
  * **Detected Vertical:** Healthcare & Life Sciences
  * **Vertical Key:** `healthcare`
  * **Target Sub-Sector:** Clinical Trials / Hospital Systems / MedTech
  * **Expected Signals:** `"hospital network"`, `"decentralized clinical trial sites"`, `"post-operative cardiac patients"`
  * **Taxonomy Binding:** `{"Domain": "healthcare"}`

---

## 3. Software & SaaS (`software_saas`)

* **Input Prompt:**
  > "We are rolling out zero-trust security enforcement across our cloud-native developer platform, enabling automated container vulnerability scanning directly in Kubernetes deployment pipelines to help DevSecOps teams catch policy violations prior to production."

* **Expected Classification:**
  * **Detected Vertical:** Software & SaaS
  * **Vertical Key:** `software_saas`
  * **Target Sub-Sector:** Cloud Infrastructure / Cybersecurity / DevOps
  * **Expected Signals:** `"zero-trust security"`, `"container vulnerability scanning"`, `"Kubernetes deployment pipelines"`
  * **Taxonomy Binding:** `{"Domain": "software_saas"}`

---

## 4. Retail & E-Commerce (`retail_ecommerce`)

* **Input Prompt:**
  > "Ahead of the holiday peak, our omnichannel apparel brand is launching a buy-online-pickup-in-store (BOPIS) fulfillment tracker and personalized loyalty tier promotions to clear excess footwear inventory across our regional brick-and-mortar storefronts."

* **Expected Classification:**
  * **Detected Vertical:** Retail & E-Commerce
  * **Vertical Key:** `retail_ecommerce`
  * **Target Sub-Sector:** Omnichannel Apparel / Direct-to-Consumer (DTC)
  * **Expected Signals:** `"omnichannel apparel brand"`, `"buy-online-pickup-in-store"`, `"footwear inventory"`
  * **Taxonomy Binding:** `{"Domain": "retail_ecommerce"}`

---

## 5. Travel & Hospitality (`travel_hospitality`)

* **Input Prompt:**
  > "Our regional passenger airline is overhauling its frequent-flyer loyalty booking flow to introduce dynamic cash-and-miles seat upgrades and premium cabin ancillary add-ons ahead of the peak summer travel season."

* **Expected Classification:**
  * **Detected Vertical:** Travel & Hospitality
  * **Vertical Key:** `travel_hospitality`
  * **Target Sub-Sector:** Commercial Aviation
  * **Expected Signals:** `"passenger airline"`, `"frequent-flyer loyalty booking"`, `"cash-and-miles seat upgrades"`
  * **Taxonomy Binding:** `{"Domain": "travel_hospitality"}`

---

## 6. Media & Streaming (`media_streaming`)

* **Input Prompt:**
  > "We are preparing for the upcoming tournament season by adding low-latency live sports streaming feeds and multi-camera DVR playback options to our premium ad-supported subscription tier across connected TV devices."

* **Expected Classification:**
  * **Detected Vertical:** Media & Streaming
  * **Vertical Key:** `media_streaming`
  * **Target Sub-Sector:** Live Sports / Subscription VOD
  * **Expected Signals:** `"live sports streaming feeds"`, `"multi-camera DVR playback"`, `"ad-supported subscription tier"`
  * **Taxonomy Binding:** `{"Domain": "media_streaming"}`

---

## 7. Manufacturing & Distribution (`manufacturing_dist`)

* **Input Prompt:**
  > "We are implementing real-time telematics and predictive maintenance sensors across our fleet of hydraulic excavators to minimize unscheduled assembly line downtime and streamline OEM spare parts supply chains."

* **Expected Classification:**
  * **Detected Vertical:** Manufacturing & Distribution
  * **Vertical Key:** `manufacturing_dist`
  * **Target Sub-Sector:** Industrial Equipment / Supply Chain Logistics
  * **Expected Signals:** `"predictive maintenance sensors"`, `"hydraulic excavators"`, `"OEM spare parts supply chains"`
  * **Taxonomy Binding:** `{"Domain": "manufacturing_dist"}`

---

## 8. Professional Services (`professional_services`)

* **Input Prompt:**
  > "Our global management consultancy is rolling out an automated compliance audit and tax readiness diagnostic portal to help multinational corporate clients prepare for upcoming statutory reporting mandates and cross-border M&A transactions."

* **Expected Classification:**
  * **Detected Vertical:** Professional Services
  * **Vertical Key:** `professional_services`
  * **Target Sub-Sector:** Management Consulting / Tax & Audit
  * **Expected Signals:** `"management consultancy"`, `"tax readiness diagnostic"`, `"statutory reporting mandates"`
  * **Taxonomy Binding:** `{"Domain": "professional_services"}`

---

## 9. Bonus: Multi-Domain Ambiguity Edge Case

* **Input Prompt:**
  > "We are partnering with a national pharmacy chain to sell over-the-counter medical monitoring devices directly to consumers online, with integrated curbside fulfillment and same-day delivery."

* **Objective:** Evaluates whether the classifier resolves tension between `retail_ecommerce` (DTC checkout, curbside fulfillment) and `healthcare` (medical devices, pharmacy), and inspects the resulting confidence weighting.
