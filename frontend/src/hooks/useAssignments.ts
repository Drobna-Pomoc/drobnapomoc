import { fetchListMyAssignments } from "../services/assignmentsService";
import { useAsyncData } from "./useAsyncData";

export function useListMyAssignments() {
    const { data: apiMyAssignmentsList, isLoading, error, forceReload } = useAsyncData(fetchListMyAssignments)
    return { apiMyAssignmentsList, isLoading, error, forceReload }
}