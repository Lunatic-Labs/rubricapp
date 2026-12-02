import { test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import {
    clickElementWithTestId
} from "../../../../../testUtilities";
import TabManager from "../ReportTabs";

// AppState receives isSuperAdmin as a prop, so the flag lives under props on the
// navbar it passes down. A bare {} here would crash the render.
function makeNavbar(isSuperAdmin = false) {
    return { props: { isSuperAdmin } };
}

test("ReportTabs.test.tsx Test 1: should render a tab for each reporting section", () => {
    render(<TabManager navbar={makeNavbar()} activeTab="Assessment Status" setTab={vi.fn()} />);

    expect(screen.getByTestId("assessment-status-tab")).toBeInTheDocument();
    expect(screen.getByTestId("rating-and-feedback-tab")).toBeInTheDocument();
    expect(screen.getByTestId("export-graph-comparison-tab")).toBeInTheDocument();
});

test("ReportTabs.test.tsx Test 2: clicking the Ratings and Feedback tab should call setTab with the matching label", () => {
    const setTab = vi.fn();
    render(<TabManager navbar={makeNavbar()} activeTab="Assessment Status" setTab={setTab} />);

    clickElementWithTestId("rating-and-feedback-tab");

    expect(setTab).toHaveBeenCalledWith("Ratings and Feedback");
});

test("ReportTabs.test.tsx Test 3: clicking the Export Graph Comparison tab should call setTab with the matching label", () => {
    const setTab = vi.fn();
    render(<TabManager navbar={makeNavbar()} activeTab="Assessment Status" setTab={setTab} />);

    clickElementWithTestId("export-graph-comparison-tab");

    expect(setTab).toHaveBeenCalledWith("Export Graph Comparison");
});

test("ReportTabs.test.tsx Test 4: should initialize the selected tab index from the activeTab prop", () => {
    render(<TabManager navbar={makeNavbar()} activeTab="Ratings and Feedback" setTab={vi.fn()} />);

    expect(screen.getByTestId("rating-and-feedback-tab")).toHaveAttribute("aria-selected", "true");
});

test("ReportTabs.test.tsx Test 5: should hide the Ratings and Feedback tab from a super admin", () => {
    render(<TabManager navbar={makeNavbar(true)} activeTab="Assessment Status" setTab={vi.fn()} />);

    expect(screen.queryByTestId("rating-and-feedback-tab")).not.toBeInTheDocument();

    // The other two are unaffected.
    expect(screen.getByTestId("assessment-status-tab")).toBeInTheDocument();
    expect(screen.getByTestId("export-graph-comparison-tab")).toBeInTheDocument();
});

test("ReportTabs.test.tsx Test 6: should show the Ratings and Feedback tab to an admin", () => {
    render(<TabManager navbar={makeNavbar(false)} activeTab="Assessment Status" setTab={vi.fn()} />);

    expect(screen.getByTestId("rating-and-feedback-tab")).toBeInTheDocument();
});

test("ReportTabs.test.tsx Test 7: should keep Export Graph Comparison selectable for a super admin", () => {
    // Removing a tab shifts the ones after it. Selecting by position rather than by
    // tab would land a super admin on the wrong one here.
    const setTab = vi.fn();
    render(<TabManager navbar={makeNavbar(true)} activeTab="Export Graph Comparison" setTab={setTab} />);

    expect(screen.getByTestId("export-graph-comparison-tab")).toHaveAttribute("aria-selected", "true");

    clickElementWithTestId("export-graph-comparison-tab");

    expect(setTab).toHaveBeenCalledWith("Export Graph Comparison");
});

test("ReportTabs.test.tsx Test 8: should fall back to the first tab when a super admin arrives on the hidden one", () => {
    render(<TabManager navbar={makeNavbar(true)} activeTab="Ratings and Feedback" setTab={vi.fn()} />);

    expect(screen.getByTestId("assessment-status-tab")).toHaveAttribute("aria-selected", "true");
});

test("ReportTabs.test.tsx Test 9: should fall back to the first tab when activeTab names no tab", () => {
    // Guards the lookup itself. Matching used to be against a separate set of
    // strings that nothing ever passed, so every view silently opened on the first
    // tab; a miss now means a genuinely unknown value, not a routine one.
    render(<TabManager navbar={makeNavbar()} activeTab="Improvement" setTab={vi.fn()} />);

    expect(screen.getByTestId("assessment-status-tab")).toHaveAttribute("aria-selected", "true");
});
