// OrganizationalTree.jsx
import TreeNode from "../TreeNode/TreeNode";

export default function OrganizationalTree({
  data,
  selectedNodes,
  setSelectedNodes,
  multiple = false,
  allowedTypes = null,
}) {
  return (
    <div className="p-3">
      {data.map((node) => (
        <TreeNode
          key={node._id}
          node={node}
          selectedNodes={selectedNodes}
          setSelectedNodes={setSelectedNodes}
          multiple={multiple}
          allowedTypes={allowedTypes}
        />
      ))}
    </div>
  );
}
