package com.ai.novel.service;

import com.ai.novel.entity.Novel;
import com.ai.novel.entity.WorldView;
import com.ai.novel.exception.OwnershipException;
import com.ai.novel.repository.NovelRepository;
import com.ai.novel.repository.WorldViewRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class WorldViewService {

    @Autowired
    private WorldViewRepository worldViewRepository;

    @Autowired
    private NovelRepository novelRepository;

    public List<WorldView> getWorldViewsByNovelId(Long novelId, Long userId) {
        checkNovelOwnership(novelId, userId);
        return worldViewRepository.findByNovelId(novelId);
    }

    public Optional<WorldView> getWorldViewById(Long id, Long userId) {
        WorldView worldView = worldViewRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("世界观不存在"));
        checkNovelOwnership(worldView.getNovelId(), userId);
        return Optional.of(worldView);
    }

    public Optional<WorldView> getWorldViewByNovelIdAndName(Long novelId, String name, Long userId) {
        checkNovelOwnership(novelId, userId);
        return worldViewRepository.findByNovelIdAndName(novelId, name);
    }

    @Transactional
    public WorldView createWorldView(Long novelId, String name, String description, Long userId) {
        checkNovelOwnership(novelId, userId);
        WorldView worldView = new WorldView();
        worldView.setNovelId(novelId);
        worldView.setName(name);
        worldView.setDescription(description);

        return worldViewRepository.save(worldView);
    }

    @Transactional
    public WorldView updateWorldView(Long id, String name, String description, Long userId) {
        WorldView worldView = worldViewRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("世界观不存在"));

        checkNovelOwnership(worldView.getNovelId(), userId);

        if (name != null) {
            worldView.setName(name);
        }

        if (description != null) {
            worldView.setDescription(description);
        }

        return worldViewRepository.save(worldView);
    }

    @Transactional
    public void deleteWorldView(Long id, Long userId) {
        WorldView worldView = worldViewRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("世界观不存在"));

        checkNovelOwnership(worldView.getNovelId(), userId);

        worldViewRepository.delete(worldView);
    }

    /**
     * 校验指定 worldView 是否属于当前用户（通过 worldView.novelId → novel.userId 链路）。
     * 供其他 Service（Character/Organization/Setting/Protagonist/Item/CustomCard）调用。
     */
    public void checkWorldViewOwnership(Long worldViewId, Long userId) {
        WorldView worldView = worldViewRepository.findById(worldViewId)
                .orElseThrow(() -> new RuntimeException("世界观不存在"));
        checkNovelOwnership(worldView.getNovelId(), userId);
    }

    /**
     * 校验指定 novel 是否属于当前用户。不属于则抛 OwnershipException（由全局异常处理器映射为 403）。
     */
    private void checkNovelOwnership(Long novelId, Long userId) {
        Novel novel = novelRepository.findById(novelId)
                .orElseThrow(() -> new RuntimeException("作品不存在"));
        if (!novel.getUserId().equals(userId)) {
            throw new OwnershipException("无权访问该作品");
        }
    }
}
