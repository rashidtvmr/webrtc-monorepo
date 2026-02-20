import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import Header from "../components/Header";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	component: RootComponent,
});

function RootComponent() {
	const router = useRouterState();
	const isMeetPage = router.location.pathname.startsWith("/meet");

	return (
		<>
			{!isMeetPage && <Header />}
			<Outlet />
		</>
	);
}
