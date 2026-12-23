# Design Unified navigation across CATS and SITE

https://env-digital.atlassian.net/browse/SRS-1828

CATS: `../../nr-epd-digital-services`
SITE: `../../nr-site-registry`

## Description

User Story

As an internal SRS staff member,

I want to navigate easily between CATS and SITE using a consistent platform navigation,

so that I can access the information and tools I need without switching between disconnected application experiences or navigating through unnecessary menus.

Background

A new platform design has been developed for epp.gov.bc.ca to provide a more unified experience across SRS applications.

Currently, CATS and SITE have separate navigation structures, with functionality accessed primarily through left-side navigation.

We want to simplify this experience by introducing consistent top navigation, making it easier for staff to:

Switch between CATS and SITE.

Access frequently used application functions.

Understand which application they are working in.

Open multiple application views in separate browser tabs.

Move between applications without unnecessary navigation steps.

This design is primarily intended for internal Ministry staff, with navigation options reflecting their system permissions.

Objective

Design and prototype a unified navigation experience for CATS and SITE that aligns with the new SRS platform design.

The design should establish a consistent navigation pattern while preserving the distinct functionality and permissions of each application.

1. Design unified platform navigation

Using the new Figma platform design:

Design a consistent top navigation structure for CATS and SITE.

Provide a clear way to switch between applications.

Ensure staff can identify which application they are currently using.

Establish consistent navigation behaviour across both applications.

Consider how the navigation works when users have access to only one application.

Minimize unnecessary navigation elements and visual clutter.

Expected outcome: Staff experience CATS and SITE as connected parts of the SRS platform.

2. Design CATS top navigation

The primary CATS navigation should include:

Navigation item

Purpose

Dashboard

Access the CATS dashboard and relevant work information.

All Applications

View, search, and access applications.

Manage People

Access people management functionality.

Design considerations:

Make primary navigation consistently accessible.

Clearly indicate the active section.

Support navigation between sections without losing context unnecessarily.

Preserve role-based access to restricted functionality.

Identify any existing left-navigation functionality that must remain accessible.

3. Design SITE top navigation

The primary SITE navigation should include:

Navigation item

Purpose

Dashboard

Access the SITE dashboard.

Search

Access both text-based and map-based searches.

SR Approvals

Access approvals functionality, based on user permissions.

For Search, explore the best way to provide access to:

Text Search

Map Search

This could be achieved through a dropdown, secondary navigation, or tabs within the Search section.

Design should recommend the simplest, most intuitive approach.

SR Approvals must only be available to users with the appropriate permissions.

4. Reduce left-side navigation

Review the existing left navigation in both applications.

Identify which items should move to top navigation.

Determine whether any secondary navigation is still required.

Remove unnecessary duplication.

Preserve access to existing functionality.

Ensure the new navigation does not make less frequently used features harder to find.

The intention is to simplify navigation, not remove application capabilities.

5. Support multiple browser tabs

Design navigation interactions that allow staff to work across multiple application views.

Examples:

Keep a CATS application open while searching SITE.

Open SITE Map Search in another browser tab.

Open multiple CATS applications for comparison.

Switch between CATS and SITE without losing work in another tab.

Requirements:

Navigation links should support standard browser behaviour, including opening in a new tab.

Users should not be forced into a single-tab workflow.

Direct links to specific application views should remain usable.

Navigation should behave consistently across applications.

The design should also consider how users return to the correct application context.

6. Prototype and validate

Create a clickable Figma prototype demonstrating:

Logging into the SRS platform.

Selecting CATS or SITE.

Navigating between primary sections.

Switching between CATS and SITE.

Using SITE Text Search and Map Search.

Accessing role-restricted functionality.

Opening multiple views in separate browser tabs.

Review the prototype with the product and development teams before implementation.

![Sample navigation](image.png)
