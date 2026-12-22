export default function Layout(props: {
  children: React.ReactNode;
  top_flex: React.ReactNode;
}) {
  return (
    <div className="grow flex-col pt-6">
      {props.top_flex}
      {props.children}
    </div>
  );
}
