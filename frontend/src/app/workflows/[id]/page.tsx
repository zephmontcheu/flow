import React from "react";
import ExecutionDashboard from "@/components/workflows/ExecutionDashboard";

export default async function WorkflowExecutionPage({ params }: { params: { id: string } }) {
    // Fetch initial state
    let initialData = { id: params.id, status: "ERROR", steps: [] };
    try {
        // We use no-store to always fetch the latest on initial load
        const res = await fetch(`http://127.0.0.1:8000/api/v1/workflows/${params.id}`, { cache: 'no-store' });
        if (res.ok) {
            initialData = await res.json();
        } else {
            console.error("Failed to fetch workflow status", res.status);
        }
    } catch (e) {
        console.error("Network error fetching workflow status", e);
    }

    return (
        <ExecutionDashboard workflowId={params.id} initialData={initialData} />
    );
}
