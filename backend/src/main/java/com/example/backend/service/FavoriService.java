package com.example.backend.service;

import com.example.backend.dto.response.FavoriResponseDto;
import com.example.backend.entity.Post;
import com.example.backend.entity.PostFavori;
import com.example.backend.entity.PostFavoriId;
import com.example.backend.entity.StatutPost;
import com.example.backend.entity.StatutUser;
import com.example.backend.entity.User;
import com.example.backend.repository.PostFavoriRepository;
import com.example.backend.repository.PostRepository;
import com.example.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FavoriService {

    private final PostFavoriRepository postFavoriRepository;
    private final PostRepository postRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<Integer> listerMesFavoris(Integer userId) {
        trouverUtilisateurActif(userId);
        return postFavoriRepository.findByUserId(userId).stream()
                .map(pf -> pf.getId().getPostId())
                .toList();
    }

    @Transactional
    public FavoriResponseDto basculerFavori(Integer userId, Integer postId) {
        User moi = trouverUtilisateurActif(userId);
        Post post = postRepository.findById(postId)
                .filter(p -> p.getStatut() == StatutPost.PUBLIE)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Post introuvable ou non publié : " + postId));

        PostFavoriId cle = new PostFavoriId(moi.getId(), post.getId());
        boolean favori;
        if (postFavoriRepository.existsById(cle)) {
            postFavoriRepository.deleteById(cle);
            favori = false;
        } else {
            PostFavori pf = new PostFavori(moi, post);
            pf.setId(cle);
            postFavoriRepository.save(pf);
            favori = true;
        }
        return new FavoriResponseDto(post.getId(), favori);
    }

    private User trouverUtilisateurActif(Integer userId) {
        return userRepository.findById(userId)
                .filter(user -> user.getStatut() == StatutUser.ACTIF)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Utilisateur inconnu ou inactif : " + userId));
    }
}
