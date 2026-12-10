This is a front-end application that is connected to an Optimizely SaaS CMS instance customized for the NBC Knowledge Re-imagined opportunity. Specific instructions from NBC were to base the demonstration on a Help Centre article covering how a customer updates their payment method, using the existing NOW and Peacock articles as reference examples.

https://www.nowtv.com/gb/help/article/change-my-payment-method-or-billing-address
https://www.peacocktv.com/help/article/how-do-i-change-my-payment-method

Using these pages as references we designed content types and components in this project along with two themes.

Here are the capabilities of this front-end application together with the Optimizely SaaS CMS:

- Defined applications with hosts in the CMS
    - nowtv.optimoey.com
    - peacock.optimoey.com
- Created content types
    - NbcSharedNoticeBlock
    - NbcStepGroupBlock
    - NbcInstructionStep
    - NbcPartnerCardGridBlock
    - NbcFaqAccordionBlock
    - NbcImageBlock
    - NbcHelpArticle
- Create a BlankExperience
- Create a NbcHelpArticle
- Create a shared block of type NbcStepGroupBlock that can be placed in the mainContent property of a NbcHelpArticle
    - the shared block can be modified and the changes can be seen in all NbcHelpArticles that have the block referenced